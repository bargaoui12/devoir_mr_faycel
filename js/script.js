// EV Tunisia — small interactions
document.addEventListener('DOMContentLoaded', () => {
  // Highlight active nav link on scroll
  const links = document.querySelectorAll('.nav a');
  const sections = ['home', 'map', 'about', 'contact'].map(id => document.getElementById(id)).filter(Boolean);

  function setActive() {
    const scrollY = window.scrollY + 120;
    let current = 'home';
    sections.forEach(sec => {
      if (sec.offsetTop <= scrollY) current = sec.id;
    });
    links.forEach(l => {
      l.classList.toggle('active', l.getAttribute('href') === '#' + current);
    });
  }
  window.addEventListener('scroll', setActive);
  setActive();

  // Map pin interactions
  document.querySelectorAll('.map-pin').forEach(pin => {
    pin.addEventListener('click', () => {
      document.querySelectorAll('.map-pin').forEach(p => p.classList.remove('selected'));
      pin.classList.add('selected');
      console.log('Selected station:', pin.dataset.tip);
    });
  });

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // CTA button
  const cta = document.querySelector('.cta-btn');
  if (cta) {
    cta.addEventListener('click', () => {
      const dl = document.getElementById('download');
      if (dl) dl.scrollIntoView({ behavior: 'smooth' });
    });
  }
});
