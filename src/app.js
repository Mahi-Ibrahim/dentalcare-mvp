// DentalCare MVP – UI layer. All user text is rendered with textContent (no innerHTML) to prevent XSS.
import {
  createPatient, searchPatients, createAppointment, cancelAppointment,
  appointmentsForDay, addTreatment, patientHistory, fromMinutes, toMinutes,
} from './core.js';
import { load, save, reset } from './storage.js';

let state = load();
const $ = (sel) => document.querySelector(sel);
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const patientName = (id) => state.patients.find((p) => p.id === id)?.name ?? '(deleted)';
const money = (n) => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function toast(msg, ok = true) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast show ${ok ? 'ok' : 'err'}`;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.className = 'toast'; }, 3200);
}

function row(cells, cls) {
  const tr = document.createElement('tr');
  if (cls) tr.className = cls;
  for (const c of cells) {
    const td = document.createElement('td');
    if (c instanceof Node) td.append(c); else td.textContent = c ?? '';
    tr.append(td);
  }
  return tr;
}
function fill(tbody, rows, cols, emptyText) {
  tbody.replaceChildren(...(rows.length ? rows : [row([emptyText], 'empty')]));
  if (!rows.length) tbody.firstChild.firstChild.colSpan = cols;
}
const commit = () => { save(state); render(); };

function handle(form, fn) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      fn(Object.fromEntries(new FormData(form)));
      commit();
    } catch (err) {
      toast(err.message, false);
    }
  });
}

// ---- forms ----
handle($('#patient-form'), (data) => {
  const p = createPatient(state.patients, data);
  state.patients.push(p);
  $('#patient-form').reset();
  toast(`Registered ${p.name}`);
});

handle($('#appointment-form'), (data) => {
  const a = createAppointment(state.appointments, state.patients, data);
  state.appointments.push(a);
  $('#appt-day').value = a.date;
  toast(`Booked ${patientName(a.patientId)} with ${a.dentist} at ${a.start}`);
});

handle($('#treatment-form'), (data) => {
  const t = addTreatment(state.treatments, state.patients, data);
  state.treatments.push(t);
  toast(`Recorded ${t.procedure} for ${patientName(t.patientId)}`);
});

// ---- render ----
function renderPatientSelects() {
  for (const sel of document.querySelectorAll('.patient-select')) {
    const keep = sel.value;
    const opts = searchPatients(state.patients, '').map((p) => new Option(`${p.name} (${p.phone})`, p.id));
    sel.replaceChildren(new Option('— select patient —', ''), ...opts);
    sel.value = state.patients.some((p) => p.id === keep) ? keep : '';
  }
}

function renderToday() {
  const d = today();
  $('#today-date').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const list = appointmentsForDay(state.appointments, d);
  $('#stat-today').textContent = list.length;
  $('#stat-patients').textContent = state.patients.length;
  $('#stat-treatments').textContent = state.treatments.length;
  fill($('#today-list'), list.map((a) => row([
    `${a.start}–${fromMinutes(toMinutes(a.start) + a.duration)}`, patientName(a.patientId), a.dentist, a.reason,
  ])), 4, 'No appointments today');
}

function renderPatients() {
  const list = searchPatients(state.patients, $('#patient-search').value);
  fill($('#patient-list'), list.map((p) => row([p.name, p.phone, p.birthDate, p.notes])), 4, 'No patients found');
}

function renderAppointments() {
  const day = $('#appt-day').value || today();
  const list = appointmentsForDay(state.appointments, day, { includeCancelled: true });
  fill($('#appointment-list'), list.map((a) => {
    let action = '';
    if (a.status === 'booked') {
      action = document.createElement('button');
      action.className = 'small ghost danger';
      action.textContent = 'Cancel';
      action.onclick = () => { state.appointments = cancelAppointment(state.appointments, a.id); commit(); toast('Appointment cancelled'); };
    }
    return row([`${a.start}–${fromMinutes(toMinutes(a.start) + a.duration)}`, patientName(a.patientId), a.dentist, a.reason, a.status, action],
      a.status === 'cancelled' ? 'cancelled' : '');
  }), 6, 'No appointments on this day');
}

function renderTreatments() {
  const pid = $('#treatment-form [name=patientId]').value;
  if (!pid) {
    $('#history-title').textContent = 'Select a patient to see their history';
    fill($('#treatment-list'), [], 4, '—');
    $('#treatment-total').textContent = money(0);
    return;
  }
  const { items, total } = patientHistory(state.treatments, pid);
  $('#history-title').textContent = `History – ${patientName(pid)}`;
  fill($('#treatment-list'), items.map((t) => {
    const r = row([t.date, t.procedure, t.tooth, money(t.cost)]);
    r.lastChild.className = 'num';
    return r;
  }), 4, 'No treatments recorded yet');
  $('#treatment-total').textContent = money(total);
}

function render() {
  renderPatientSelects();
  renderToday();
  renderPatients();
  renderAppointments();
  renderTreatments();
}

// ---- navigation & misc ----
for (const tab of document.querySelectorAll('.tab')) {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${tab.dataset.view}`));
  });
}
$('#patient-search').addEventListener('input', renderPatients);
$('#appt-day').addEventListener('change', renderAppointments);
$('#treatment-form [name=patientId]').addEventListener('change', renderTreatments);
$('#reset').addEventListener('click', () => {
  if (confirm('Delete all demo data stored in this browser?')) { state = reset(); render(); toast('All data cleared'); }
});
$('#seed').addEventListener('click', () => {
  try {
    const d = today();
    const add = (p) => { const x = createPatient(state.patients, p); state.patients.push(x); return x; };
    const a = add({ name: 'Ali Yılmaz', phone: '0532 100 20 30', birthDate: '1988-04-12', notes: 'Penicillin allergy' });
    const b = add({ name: 'Ayşe Demir', phone: '0555 200 30 40', birthDate: '1995-09-03' });
    const c = add({ name: 'Mehmet Kaya', phone: '0544 300 40 50', birthDate: '1972-01-25', notes: 'Diabetic' });
    for (const [p, dentist, start, duration, reason] of [
      [a, 'Dr. Kaya', '09:30', 30, 'Check-up'], [b, 'Dr. Arslan', '10:00', 60, 'Root canal (session 2)'],
      [c, 'Dr. Kaya', '11:00', 45, 'Filling'], [a, 'Dr. Öztürk', '15:00', 30, 'Cleaning']]) {
      state.appointments.push(createAppointment(state.appointments, state.patients, { patientId: p.id, dentist, date: d, start, duration, reason }));
    }
    for (const [p, date, procedure, tooth, cost] of [
      [a, '2026-09-14', 'Composite filling', '36', 1800], [a, '2026-11-02', 'Scaling & polishing', '', 950],
      [b, '2026-12-01', 'Root canal (session 1)', '46', 4200]]) {
      state.treatments.push(addTreatment(state.treatments, state.patients, { patientId: p.id, date, procedure, tooth, cost }));
    }
    commit();
    toast('Demo data loaded');
  } catch (err) {
    toast(`Demo data already loaded (${err.message})`, false);
  }
});

for (const input of document.querySelectorAll('input[type=date][name=date], #appt-day')) input.value = today();
render();
