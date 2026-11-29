document.addEventListener('DOMContentLoaded', async () => {
  const email = document.getElementById('admin-email');
  const error = document.getElementById('admin-error');
  const logout = document.getElementById('logout');
  const form = document.getElementById('station-form');
  const stationList = document.getElementById('admin-stations');
  const stationCount = document.getElementById('station-count');
  const stationFeedback = document.getElementById('station-feedback');
  const stationTitle = document.getElementById('station-form-title');
  const stationSubmit = document.getElementById('station-submit');
  const cancelEdit = document.getElementById('station-cancel');

  async function api(url, options) {
    let response;
    try {
      response = await fetch(url, { credentials: 'same-origin', ...options });
    } catch {
      throw new Error('Serveur inaccessible. Vérifiez que le serveur EV Tunisia est lancé.');
    }

    const body = response.status === 204 ? null : await response.json().catch(() => null);
    if (response.status === 401) {
      window.location.replace('/connexion.html');
      throw new Error('Votre session a expiré.');
    }
    if (!response.ok) {
      throw new Error(body && body.error ? body.error : 'La requête a échoué.');
    }
    return body;
  }

  function setStationFeedback(message, isError) {
    stationFeedback.textContent = message;
    stationFeedback.classList.toggle('is-error', Boolean(isError));
  }

  function formatStatus(status) {
    return status === 'available' ? 'Disponible' : status === 'busy' ? 'Occupée' : 'Hors ligne';
  }

  function makeAction(label, className, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  }

  function beginEdit(station) {
    ['name', 'address', 'lat', 'lng', 'kw', 'bornes', 'connectors', 'hours', 'price', 'status', 'source']
      .forEach(field => { form.elements.namedItem(field).value = station[field]; });
    form.elements.namedItem('verified').checked = station.verified;
    form.elements.namedItem('id').value = station.id;
    stationTitle.textContent = `Modifier ${station.name}`;
    stationSubmit.textContent = 'Enregistrer les modifications';
    cancelEdit.hidden = false;
    setStationFeedback('', false);
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.elements.namedItem('name').focus();
  }

  function renderStations(stations) {
    stationCount.textContent = String(stations.length);
    stationList.replaceChildren();

    if (stations.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'admin-empty';
      empty.textContent = 'Aucune station enregistrée. Ajoutez la première ci-dessus.';
      stationList.appendChild(empty);
      return;
    }

    stations.forEach(station => {
      const item = document.createElement('li');
      item.className = 'admin-station-item';

      const details = document.createElement('div');
      details.className = 'admin-station-details';
      const heading = document.createElement('div');
      heading.className = 'admin-station-heading';

      const name = document.createElement('h3');
      name.textContent = station.name;
      const verification = document.createElement('span');
      verification.className = `admin-badge ${station.verified ? 'is-verified' : 'is-unverified'}`;
      verification.textContent = station.verified ? 'Vérifiée' : 'À vérifier';
      heading.append(name, verification);

      const address = document.createElement('p');
      address.textContent = station.address;
      const meta = document.createElement('p');
      meta.className = 'admin-station-meta';
      const isOpenStreetMapStation = station.source.startsWith('OpenStreetMap (ODbL):');
      meta.textContent = isOpenStreetMapStation && (!station.kw || !station.bornes)
        ? `Puissance et bornes à compléter · À vérifier · ${station.lat}, ${station.lng}`
        : `${station.kw} kW · ${station.bornes} borne(s) · ${formatStatus(station.status)} · ${station.lat}, ${station.lng}`;

      details.append(heading, address, meta);
      if (station.source) {
        const source = document.createElement('p');
        source.className = 'admin-station-meta';
        source.textContent = `Source : ${station.source}`;
        details.appendChild(source);
      }

      const actions = document.createElement('div');
      actions.className = 'admin-station-actions';
      actions.append(
        makeAction('Modifier', 'admin-action', () => beginEdit(station)),
        makeAction('Supprimer', 'admin-action is-danger', async () => {
          if (!window.confirm(`Supprimer la station « ${station.name} » ?`)) return;
          try {
            await api(`/api/admin/stations/${station.id}`, { method: 'DELETE' });
            resetForm();
            await loadStations();
            setStationFeedback('Station supprimée. La carte publique sera mise à jour après rechargement.', false);
          } catch (requestError) {
            setStationFeedback(requestError.message, true);
          }
        }),
      );
      item.append(details, actions);
      stationList.appendChild(item);
    });
  }

  async function loadStations() {
    stationList.innerHTML = '<li class="admin-empty">Chargement des stations…</li>';
    const stations = await api('/api/admin/stations');
    renderStations(stations);
  }

  function resetForm() {
    form.reset();
    form.elements.namedItem('id').value = '';
    stationTitle.textContent = 'Ajouter une station';
    stationSubmit.textContent = 'Ajouter la station';
    cancelEdit.hidden = true;
  }

  try {
    const user = await api('/api/auth/me');
    email.textContent = user.email;
    await loadStations();
  } catch (requestError) {
    error.textContent = requestError.message;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const station = Object.fromEntries(new FormData(form).entries());
    const id = station.id;
    station.lat = Number(station.lat);
    station.lng = Number(station.lng);
    station.kw = Number(station.kw);
    station.bornes = Number(station.bornes);
    station.price = Number(station.price);
    station.verified = form.elements.namedItem('verified').checked;
    delete station.id;

    stationSubmit.disabled = true;
    setStationFeedback('', false);
    try {
      await api(id ? `/api/admin/stations/${id}` : '/api/admin/stations', {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(station),
      });
      resetForm();
      await loadStations();
      setStationFeedback('Station enregistrée. La carte publique sera mise à jour après rechargement.', false);
    } catch (requestError) {
      setStationFeedback(requestError.message, true);
    } finally {
      stationSubmit.disabled = false;
    }
  });

  cancelEdit.addEventListener('click', () => {
    resetForm();
    setStationFeedback('', false);
  });

  logout.addEventListener('click', async () => {
    logout.disabled = true;
    try {
      await api('/api/auth/logout', { method: 'POST' });
      window.location.replace('/connexion.html');
    } catch (requestError) {
      error.textContent = requestError.message;
      logout.disabled = false;
    }
  });
});
