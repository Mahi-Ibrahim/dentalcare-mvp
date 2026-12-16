// DentalCare MVP – core domain logic (pure functions, no DOM, fully unit-tested).

export const CLINIC_OPEN = '09:00';
export const CLINIC_CLOSE = '18:00';
export const MIN_DURATION = 15;
export const MAX_DURATION = 120;

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

let counter = 0;
export function newId(prefix) {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

const clean = (v) => (typeof v === 'string' ? v.trim() : '');
const normalizePhone = (p) => clean(p).replace(/[\s()-]/g, '');

export function toMinutes(hhmm) {
  if (!/^\d{2}:\d{2}$/.test(hhmm || '')) throw new ValidationError('Time must be in HH:MM format.');
  const [h, m] = hhmm.split(':').map(Number);
  if (h > 23 || m > 59) throw new ValidationError('Time must be a valid clock time.');
  return h * 60 + m;
}

export function fromMinutes(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function assertDate(d, label = 'Date') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '') || Number.isNaN(Date.parse(d))) {
    throw new ValidationError(`${label} must be a valid date (YYYY-MM-DD).`);
  }
}

// ---------- Patients (US-01) ----------

export function createPatient(patients, input) {
  const name = clean(input.name);
  const phone = normalizePhone(input.phone);
  if (name.length < 2) throw new ValidationError('Patient name is required (at least 2 characters).');
  if (!/^\+?\d{10,13}$/.test(phone)) throw new ValidationError('Phone must contain 10–13 digits.');
  if (patients.some((p) => p.phone === phone)) throw new ValidationError('A patient with this phone number already exists.');
  if (input.birthDate) assertDate(input.birthDate, 'Birth date');
  return {
    id: newId('pat'),
    name,
    phone,
    birthDate: input.birthDate || '',
    notes: clean(input.notes),
  };
}

export function searchPatients(patients, query) {
  const q = clean(query).toLowerCase();
  const qDigits = q.replace(/\D/g, '');
  const sorted = [...patients].sort((a, b) => a.name.localeCompare(b.name));
  if (!q) return sorted;
  return sorted.filter(
    (p) => p.name.toLowerCase().includes(q) || (qDigits.length > 0 && p.phone.includes(qDigits)),
  );
}

// ---------- Appointments (US-02, US-04) ----------

export function overlaps(a, b) {
  const aStart = toMinutes(a.start);
  const bStart = toMinutes(b.start);
  return a.date === b.date && aStart < bStart + b.duration && bStart < aStart + a.duration;
}

export function createAppointment(appointments, patients, input) {
  const patient = patients.find((p) => p.id === input.patientId);
  if (!patient) throw new ValidationError('Select an existing patient.');
  const dentist = clean(input.dentist);
  if (!dentist) throw new ValidationError('Dentist is required.');
  assertDate(input.date);
  const duration = Number(input.duration);
  if (!Number.isInteger(duration) || duration < MIN_DURATION || duration > MAX_DURATION) {
    throw new ValidationError(`Duration must be ${MIN_DURATION}–${MAX_DURATION} minutes.`);
  }
  const start = toMinutes(input.start);
  if (start < toMinutes(CLINIC_OPEN) || start + duration > toMinutes(CLINIC_CLOSE)) {
    throw new ValidationError(`Appointments must fall within clinic hours (${CLINIC_OPEN}–${CLINIC_CLOSE}).`);
  }
  const candidate = { date: input.date, start: input.start, duration };
  const active = appointments.filter((a) => a.status !== 'cancelled');
  const dentistClash = active.find((a) => a.dentist === dentist && overlaps(a, candidate));
  if (dentistClash) {
    throw new ValidationError(`${dentist} is already booked ${dentistClash.start}–${fromMinutes(toMinutes(dentistClash.start) + dentistClash.duration)}.`);
  }
  const patientClash = active.find((a) => a.patientId === patient.id && overlaps(a, candidate));
  if (patientClash) throw new ValidationError(`${patient.name} already has an appointment at ${patientClash.start}.`);
  return {
    id: newId('apt'),
    patientId: patient.id,
    dentist,
    date: input.date,
    start: input.start,
    duration,
    reason: clean(input.reason),
    status: 'booked',
  };
}

export function cancelAppointment(appointments, id) {
  if (!appointments.some((a) => a.id === id)) throw new ValidationError('Appointment not found.');
  return appointments.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a));
}

export function appointmentsForDay(appointments, date, { includeCancelled = false } = {}) {
  return appointments
    .filter((a) => a.date === date && (includeCancelled || a.status !== 'cancelled'))
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
}

// ---------- Treatments (US-03) ----------

export function isValidFdiTooth(tooth) {
  const n = Number(tooth);
  if (!Number.isInteger(n)) return false;
  const quadrant = Math.floor(n / 10);
  const position = n % 10;
  return quadrant >= 1 && quadrant <= 4 && position >= 1 && position <= 8;
}

export function addTreatment(treatments, patients, input) {
  if (!patients.some((p) => p.id === input.patientId)) throw new ValidationError('Select an existing patient.');
  assertDate(input.date);
  const procedure = clean(input.procedure);
  if (!procedure) throw new ValidationError('Procedure is required.');
  if (input.tooth !== '' && input.tooth !== undefined && !isValidFdiTooth(input.tooth)) {
    throw new ValidationError('Tooth must use FDI notation (11–18, 21–28, 31–38, 41–48).');
  }
  const cost = Number(input.cost || 0);
  if (!Number.isFinite(cost) || cost < 0) throw new ValidationError('Cost must be zero or a positive number.');
  return {
    id: newId('trt'),
    patientId: input.patientId,
    date: input.date,
    procedure,
    tooth: input.tooth === '' || input.tooth === undefined ? '' : Number(input.tooth),
    cost: Math.round(cost * 100) / 100,
  };
}

export function patientHistory(treatments, patientId) {
  const items = treatments
    .filter((t) => t.patientId === patientId)
    .sort((a, b) => b.date.localeCompare(a.date));
  const total = Math.round(items.reduce((s, t) => s + t.cost, 0) * 100) / 100;
  return { items, total };
}
