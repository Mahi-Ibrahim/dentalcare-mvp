import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ValidationError, toMinutes, fromMinutes, createPatient, searchPatients, overlaps,
  createAppointment, cancelAppointment, appointmentsForDay, isValidFdiTooth, addTreatment, patientHistory,
} from '../src/core.js';

const ali = { id: 'p1', name: 'Ali Yilmaz', phone: '05321234567', birthDate: '', notes: '' };
const ayse = { id: 'p2', name: 'Ayse Demir', phone: '05559876543', birthDate: '', notes: '' };
const patients = [ali, ayse];
const base = { patientId: 'p1', dentist: 'Dr. Kaya', date: '2026-12-17', start: '10:00', duration: 30 };

test('time helpers convert both ways and reject bad input', () => {
  assert.equal(toMinutes('09:30'), 570);
  assert.equal(fromMinutes(570), '09:30');
  assert.throws(() => toMinutes('9:30'), ValidationError);
  assert.throws(() => toMinutes('25:00'), ValidationError);
});

test('US-01 createPatient validates and normalises input', () => {
  const p = createPatient([], { name: '  Mehmet Can ', phone: '0532 111 22 33', birthDate: '1990-05-01' });
  assert.equal(p.name, 'Mehmet Can');
  assert.equal(p.phone, '05321112233');
  assert.throws(() => createPatient([], { name: 'A', phone: '05321112233' }), /name/);
  assert.throws(() => createPatient([], { name: 'Ali', phone: '123' }), /Phone/);
  assert.throws(() => createPatient(patients, { name: 'Dup', phone: '0532 123 45 67' }), /already exists/);
  assert.throws(() => createPatient([], { name: 'Ali', phone: '05321112233', birthDate: '1990-13-45' }), /Birth date/);
});

test('US-01 searchPatients matches partial name or phone, case-insensitive', () => {
  assert.deepEqual(searchPatients(patients, 'ayse').map((p) => p.id), ['p2']);
  assert.deepEqual(searchPatients(patients, '1234').map((p) => p.id), ['p1']);
  assert.equal(searchPatients(patients, '').length, 2);
  assert.equal(searchPatients(patients, 'zzz').length, 0);
});

test('US-02 overlaps detects touching vs overlapping slots', () => {
  const a = { date: '2026-12-17', start: '10:00', duration: 30 };
  assert.equal(overlaps(a, { date: '2026-12-17', start: '10:15', duration: 30 }), true);
  assert.equal(overlaps(a, { date: '2026-12-17', start: '10:30', duration: 30 }), false);
  assert.equal(overlaps(a, { date: '2026-12-18', start: '10:00', duration: 30 }), false);
});

test('US-02 createAppointment books a valid slot', () => {
  const a = createAppointment([], patients, base);
  assert.equal(a.status, 'booked');
  assert.equal(a.duration, 30);
});

test('US-02 createAppointment rejects invalid input and clinic-hour violations', () => {
  assert.throws(() => createAppointment([], patients, { ...base, patientId: 'x' }), /existing patient/);
  assert.throws(() => createAppointment([], patients, { ...base, dentist: ' ' }), /Dentist/);
  assert.throws(() => createAppointment([], patients, { ...base, date: 'tomorrow' }), /valid date/);
  assert.throws(() => createAppointment([], patients, { ...base, duration: 10 }), /Duration/);
  assert.throws(() => createAppointment([], patients, { ...base, start: '08:30' }), /clinic hours/);
  assert.throws(() => createAppointment([], patients, { ...base, start: '17:45' }), /clinic hours/);
});

test('US-02 double-booking the same dentist or patient is rejected; cancelled slots are free', () => {
  const first = createAppointment([], patients, base);
  assert.throws(() => createAppointment([first], patients, { ...base, patientId: 'p2', start: '10:15' }), /already booked/);
  assert.throws(() => createAppointment([first], patients, { ...base, dentist: 'Dr. Arslan', start: '10:15' }), /already has an appointment/);
  const ok = createAppointment([first], patients, { ...base, patientId: 'p2', dentist: 'Dr. Arslan', start: '10:15' });
  assert.equal(ok.status, 'booked');
  const cancelled = cancelAppointment([first], first.id);
  assert.equal(cancelled[0].status, 'cancelled');
  assert.doesNotThrow(() => createAppointment(cancelled, patients, { ...base, patientId: 'p2' }));
  assert.throws(() => cancelAppointment([first], 'missing'), /not found/);
});

test('US-04 appointmentsForDay returns active slots sorted by time', () => {
  const list = [
    { id: 'a', date: '2026-12-17', start: '14:00', duration: 30, status: 'booked' },
    { id: 'b', date: '2026-12-17', start: '09:00', duration: 30, status: 'booked' },
    { id: 'c', date: '2026-12-17', start: '11:00', duration: 30, status: 'cancelled' },
    { id: 'd', date: '2026-12-18', start: '09:00', duration: 30, status: 'booked' },
  ];
  assert.deepEqual(appointmentsForDay(list, '2026-12-17').map((a) => a.id), ['b', 'a']);
  assert.equal(appointmentsForDay(list, '2026-12-17', { includeCancelled: true }).length, 3);
});

test('US-03 FDI tooth validation', () => {
  for (const t of [11, 18, 21, 38, 48]) assert.equal(isValidFdiTooth(t), true);
  for (const t of [10, 19, 51, 9, 'x', 4.5]) assert.equal(isValidFdiTooth(t), false);
});

test('US-03 addTreatment validates and patientHistory sorts newest first with total', () => {
  const t1 = addTreatment([], patients, { patientId: 'p1', date: '2026-11-02', procedure: 'Filling', tooth: '36', cost: '1500' });
  const t2 = addTreatment([], patients, { patientId: 'p1', date: '2026-12-01', procedure: 'Cleaning', tooth: '', cost: '800.5' });
  const t3 = addTreatment([], patients, { patientId: 'p2', date: '2026-12-01', procedure: 'Check-up' });
  assert.equal(t1.tooth, 36);
  assert.equal(t3.cost, 0);
  const h = patientHistory([t1, t2, t3], 'p1');
  assert.deepEqual(h.items.map((t) => t.procedure), ['Cleaning', 'Filling']);
  assert.equal(h.total, 2300.5);
  assert.throws(() => addTreatment([], patients, { patientId: 'x', date: '2026-12-01', procedure: 'X' }), /existing patient/);
  assert.throws(() => addTreatment([], patients, { patientId: 'p1', date: '2026-12-01', procedure: ' ' }), /Procedure/);
  assert.throws(() => addTreatment([], patients, { patientId: 'p1', date: '2026-12-01', procedure: 'X', tooth: '55' }), /FDI/);
  assert.throws(() => addTreatment([], patients, { patientId: 'p1', date: '2026-12-01', procedure: 'X', cost: '-5' }), /Cost/);
});
