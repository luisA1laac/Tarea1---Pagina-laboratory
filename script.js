const services = [
  { id: 'quimica-sangre', name: 'Química sanguínea' },
  { id: 'perfil-lipidos', name: 'Perfil de lípidos' },
  { id: 'prueba-covid', name: 'Prueba COVID-19' },
  { id: 'antigeno', name: 'Antígeno prostático' }
];

const STORAGE_KEY = 'laboratorio_clinico_appointments';
const serviceSelect = document.getElementById('service');
const serviceList = document.getElementById('serviceList');
const appointmentSummary = document.getElementById('appointmentsSummary');
const dateInput = document.getElementById('date');
const timeSelect = document.getElementById('time');
const bookingForm = document.getElementById('bookingForm');
const notification = document.getElementById('notification');
const heroDate = document.getElementById('heroDate');
const heroService = document.getElementById('heroService');
const heroTime = document.getElementById('heroTime');
const heroConfirm = document.getElementById('heroConfirm');
const scrollToAgendaButton = document.getElementById('scrollToAgenda');

let appointments = [];

function getToday() {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

function loadAppointments() {
  const stored = localStorage.getItem(STORAGE_KEY);
  appointments = stored ? JSON.parse(stored) : [];
}

function saveAppointments() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
}

function isSunday(dateString) {
  const date = new Date(dateString + 'T00:00:00');
  return date.getDay() === 0;
}

function buildTimeSlots() {
  const slots = [];
  const start = 7;
  const end = 17;
  for (let hour = start; hour < end; hour += 1) {
    slots.push(`${String(hour).padStart(2, '0')}:00`);
    slots.push(`${String(hour).padStart(2, '0')}:30`);
  }
  slots.push('17:00');
  return slots;
}

function formatDateLabel(dateString) {
  const date = new Date(dateString + 'T00:00:00');
  return date.toLocaleDateString('es-MX', { weekday: 'long', month: 'long', day: 'numeric' });
}

function renderServiceOptions() {
  services.forEach(service => {
    const option = document.createElement('option');
    option.value = service.id;
    option.textContent = service.name;
    serviceSelect.appendChild(option);

    const item = document.createElement('li');
    item.textContent = service.name;
    serviceList.appendChild(item);
  });
}

function renderAppointmentSummary() {
  if (!appointments.length) {
    appointmentSummary.textContent = 'No hay citas aún.';
    return;
  }
  const list = document.createElement('div');
  list.className = 'appointment-list';
  list.innerHTML = appointments
    .slice(-3)
    .reverse()
    .map(apt => {
      const serviceName = services.find(s => s.id === apt.service)?.name || apt.service;
      return `<div class="appointment-item"><strong>${serviceName}</strong><br>${apt.date} · ${apt.time}<br>${apt.name}</div>`;
    })
    .join('');
  appointmentSummary.innerHTML = '';
  appointmentSummary.appendChild(list);
}

function updateHeroDetails() {
  heroDate.textContent = dateInput.value ? formatDateLabel(dateInput.value) : '-';
  const serviceName = services.find(s => s.id === serviceSelect.value)?.name || '-';
  heroService.textContent = serviceName;
  heroTime.textContent = timeSelect.value || '-';
}

function setDateConstraints() {
  dateInput.min = getToday();
  dateInput.value = getToday();
}

function updateTimeOptions() {
  const selectedDate = dateInput.value;
  timeSelect.innerHTML = '';
  const slots = buildTimeSlots();
  const taken = appointments
    .filter(apt => apt.date === selectedDate)
    .map(apt => apt.time);

  slots.forEach(slot => {
    const option = document.createElement('option');
    option.value = slot;
    option.textContent = slot;
    if (taken.includes(slot) || isDateInPast(selectedDate, slot) || isSunday(selectedDate)) {
      option.disabled = true;
    }
    timeSelect.appendChild(option);
  });

  if (!timeSelect.value || timeSelect.selectedOptions[0].disabled) {
    const available = Array.from(timeSelect.options).find(opt => !opt.disabled);
    if (available) {
      timeSelect.value = available.value;
    }
  }
}

function isDateInPast(dateString, timeString) {
  const now = new Date();
  const candidate = new Date(`${dateString}T${timeString}:00`);
  return candidate < now;
}

function showNotification(message, type = 'success') {
  notification.textContent = message;
  notification.className = `notification ${type}`;
}

function clearNotification() {
  notification.textContent = '';
  notification.className = 'notification';
}

function validateBooking(values) {
  if (!values.name.trim() || !values.email.trim() || !values.phone.trim()) {
    showNotification('Por favor completa todos los campos.', 'error');
    return false;
  }
  if (isSunday(values.date)) {
    showNotification('El laboratorio no abre los domingos.', 'error');
    return false;
  }
  if (isDateInPast(values.date, values.time)) {
    showNotification('No puedes agendar una cita en el pasado.', 'error');
    return false;
  }
  const conflict = appointments.some(apt => apt.date === values.date && apt.time === values.time);
  if (conflict) {
    showNotification('Este horario ya está ocupado. Selecciona otro.', 'error');
    return false;
  }
  return true;
}

function handleFormSubmit(event) {
  event.preventDefault();
  const formData = new FormData(bookingForm);
  const values = {
    name: formData.get('name'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    service: formData.get('service'),
    date: formData.get('date'),
    time: formData.get('time')
  };

  if (!validateBooking(values)) {
    return;
  }

  const appointment = {
    id: crypto.randomUUID(),
    ...values,
    createdAt: new Date().toISOString()
  };
  appointments.push(appointment);
  saveAppointments();
  renderAppointmentSummary();
  updateTimeOptions();
  updateHeroDetails();
  showNotification(`Cita reservada para ${values.date} a las ${values.time}.`, 'success');
  bookingForm.reset();
  dateInput.value = getToday();
  timeSelect.value = '';
  updateTimeOptions();
}

function initPage() {
  loadAppointments();
  renderServiceOptions();
  renderAppointmentSummary();
  setDateConstraints();
  updateTimeOptions();
  updateHeroDetails();

  serviceSelect.addEventListener('change', updateHeroDetails);
  dateInput.addEventListener('change', () => {
    if (dateInput.value < getToday()) {
      dateInput.value = getToday();
    }
    updateTimeOptions();
    updateHeroDetails();
    clearNotification();
  });
  timeSelect.addEventListener('change', updateHeroDetails);
  bookingForm.addEventListener('submit', handleFormSubmit);
  scrollToAgendaButton.addEventListener('click', () => {
    document.getElementById('agenda').scrollIntoView({ behavior: 'smooth' });
  });
  heroConfirm.addEventListener('click', () => {
    document.getElementById('agenda').scrollIntoView({ behavior: 'smooth' });
  });
}

window.addEventListener('DOMContentLoaded', initPage);
