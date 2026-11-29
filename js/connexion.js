document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('login-form');
  const password = document.getElementById('password');
  const toggle = document.getElementById('toggle-password');
  const feedback = document.getElementById('auth-feedback');

  if (!form || !password || !toggle || !feedback) return;

  toggle.addEventListener('click', () => {
    const isVisible = password.type === 'text';
    password.type = isVisible ? 'password' : 'text';
    toggle.setAttribute('aria-pressed', String(!isVisible));
    toggle.setAttribute('aria-label', isVisible ? 'Afficher le mot de passe' : 'Masquer le mot de passe');
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const data = new FormData(form);
    feedback.textContent = '';
    submit.disabled = true;
    submit.textContent = 'Connexion...';

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          email: data.get('email'),
          password: data.get('password'),
          remember: data.has('remember'),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        feedback.textContent = result.error || 'Connexion impossible. Vérifiez vos identifiants.';
        return;
      }
      window.location.assign('/admin');
    } catch {
      feedback.textContent = 'Serveur inaccessible. Lancez le serveur EV Tunisia et réessayez.';
    } finally {
      submit.disabled = false;
      submit.textContent = 'Se connecter';
    }
  });
});
