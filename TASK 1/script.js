/* ==========================================================================
   AETHER LANDING PAGE LOGIC & MICRO-INTERACTIONS
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initNavbarScroll();
  initMobileMenu();
  initHeroParticles();
  initTiltCards();
  initMagneticButtons();
  initScrollReveal();
  initContactForm();
});

/* ==========================================================================
   1. FIXED NAVBAR SCROLL TRANSITION
   ========================================================================== */
function initNavbarScroll() {
  const navbar = document.getElementById('navbar');
  const scrollThreshold = 60; // Lines to control scroll-trigger threshold (in pixels)
  let lastScrollY = 0;
  let ticking = false;

  function updateNavbarState(scrollY) {
    if (scrollY > scrollThreshold) {
      navbar.classList.add('nav-scrolled');
    } else {
      navbar.classList.remove('nav-scrolled');
    }
  }

  // Throttle scroll events via requestAnimationFrame to optimize rendering performance
  window.addEventListener('scroll', () => {
    lastScrollY = window.scrollY;
    if (!ticking) {
      window.requestAnimationFrame(() => {
        updateNavbarState(lastScrollY);
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });

  // Set initial state in case page is loaded scrolled
  updateNavbarState(window.scrollY);
}

/* ==========================================================================
   2. MOBILE MENU HAMBURGER & INTERACTIVE SLIDE-IN
   ========================================================================== */
function initMobileMenu() {
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navLinks = document.querySelectorAll('.nav-link');
  
  if (!navToggle || !navMenu) return;

  function toggleMenu() {
    document.body.classList.toggle('nav-open');
  }

  function closeMenu() {
    document.body.classList.remove('nav-open');
  }

  navToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMenu();
  });

  // Close menu when clicking navigation links (essential UX detail)
  navLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Close menu when clicking outside of the drawer area
  document.addEventListener('click', (e) => {
    if (document.body.classList.contains('nav-open') && 
        !navMenu.contains(e.target) && 
        !navToggle.contains(e.target)) {
      closeMenu();
    }
  });
}

/* ==========================================================================
   3. HERO FLOATING CANVAS PARTICLES WITH MOUSE RELATIONSHIP
   ========================================================================== */
function initHeroParticles() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particles = [];
  let animationId;
  const mouse = { x: null, y: null, radius: 150 };

  // Adjust canvas bounds to fill window viewport
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
  }

  class Particle {
    constructor() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.radius = Math.random() * 2 + 1.5;
      // Drift speeds
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
      this.baseAlpha = Math.random() * 0.3 + 0.1;
      this.alpha = this.baseAlpha;
    }

    update() {
      // Periodic boundary check
      if (this.x < 0 || this.x > canvas.width) this.vx = -this.vx;
      if (this.y < 0 || this.y > canvas.height) this.vy = -this.vy;

      this.x += this.vx;
      this.y += this.vy;

      // Mouse repulsion relationship physics
      if (mouse.x !== null && mouse.y !== null) {
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        
        if (dist < mouse.radius) {
          const force = (mouse.radius - dist) / mouse.radius;
          const angle = Math.atan2(dy, dx);
          
          // Gently push particle away from cursor coordinate
          this.x += Math.cos(angle) * force * 1.5;
          this.y += Math.sin(angle) * force * 1.5;
          this.alpha = Math.min(this.baseAlpha * 2.5, 0.8);
        } else {
          // Linear decay to standard alpha value
          if (this.alpha > this.baseAlpha) {
            this.alpha -= 0.01;
          }
        }
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 242, 254, ${this.alpha})`;
      ctx.fill();
    }
  }

  function initParticles() {
    particles = [];
    // Scale count of node particles based on window dimensions
    const density = Math.min(Math.floor((canvas.width * canvas.height) / 14000), 85);
    for (let i = 0; i < density; i++) {
      particles.push(new Particle());
    }
  }

  function drawConnections() {
    const maxDistance = 115;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.hypot(dx, dy);

        if (dist < maxDistance) {
          const alpha = (1 - dist / maxDistance) * 0.12;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(127, 0, 255, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    particles.forEach(p => {
      p.update();
      p.draw();
    });

    drawConnections();
    animationId = requestAnimationFrame(animate);
  }

  // Handle pointer coordinate updates
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener('mouseleave', () => {
    mouse.x = null;
    mouse.y = null;
  });

  window.addEventListener('resize', () => {
    cancelAnimationFrame(animationId);
    resizeCanvas();
    animate();
  });

  resizeCanvas();
  animate();
}

/* ==========================================================================
   4. INTERACTIVE 3D PERSPECTIVE TILT CARDS
   ========================================================================== */
function initTiltCards() {
  const cards = document.querySelectorAll('.tilt-card');
  
  cards.forEach(card => {
    const intensity = parseFloat(card.getAttribute('data-tilt-intensity')) || 10;
    const layers = card.querySelectorAll('.layer');
    const resetTime = 350; // Lines to control hover reset transition speed (in milliseconds)
    
    // Add dynamic styles for hover styling
    card.style.transition = `transform ${resetTime}ms cubic-bezier(0.25, 0.8, 0.25, 1), box-shadow ${resetTime}ms ease, border-color ${resetTime}ms ease`;
    
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left; // Mouse relative X inside card
      const y = e.clientY - rect.top;  // Mouse relative Y inside card
      
      // Calculate mouse percentage coords relative to center: -0.5 to 0.5
      const px = (x / rect.width) - 0.5;
      const py = (y / rect.height) - 0.5;
      
      // Compute 3D rotations based on coordinates
      const rotateX = -(py * intensity).toFixed(2);
      const rotateY = (px * intensity).toFixed(2);
      
      // Override transition on mousemove to avoid drag delay
      card.style.transition = 'transform 80ms ease-out, box-shadow 0.3s ease, border-color 0.3s ease';
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
      
      // Set CSS Custom Properties for glowing sheer background coordinates
      card.style.setProperty('--mouse-x', `${(x / rect.width * 100).toFixed(1)}%`);
      card.style.setProperty('--mouse-y', `${(y / rect.height * 100).toFixed(1)}%`);

      // Parallax shifts inside layers based on depth factor
      layers.forEach(layer => {
        const depth = parseFloat(layer.getAttribute('data-depth')) || 0;
        const lx = (px * depth).toFixed(1);
        const ly = (py * depth).toFixed(1);
        layer.style.transform = `translate3d(${lx}px, ${ly}px, ${depth}px)`;
        layer.style.transition = 'transform 80ms ease-out';
      });
    });

    card.addEventListener('mouseleave', () => {
      // Smoothly snap card back to flat state on mouseleave
      card.style.transition = `transform ${resetTime}ms cubic-bezier(0.25, 0.8, 0.25, 1), box-shadow ${resetTime}ms ease, border-color ${resetTime}ms ease`;
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      
      layers.forEach(layer => {
        const depth = parseFloat(layer.getAttribute('data-depth')) || 0;
        layer.style.transition = `transform ${resetTime}ms cubic-bezier(0.25, 0.8, 0.25, 1)`;
        layer.style.transform = `translate3d(0px, 0px, ${depth}px)`;
      });
    });
  });
}

/* ==========================================================================
   5. MAGNETIC BUTTON PHYSICS
   ========================================================================== */
function initMagneticButtons() {
  const buttons = document.querySelectorAll('.magnetic-btn');

  buttons.forEach(btn => {
    const text = btn.querySelector('span');
    const threshold = 60; // Influence distance around button border (in px)
    const resetTime = 400; // Snap animation speed on leave (in ms)

    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const distance = Math.hypot(dx, dy);

      if (distance < (rect.width / 2 + threshold)) {
        // Linear attraction calculation inside bounds
        const attractX = dx * 0.35;
        const attractY = dy * 0.35;
        
        btn.style.transition = 'transform 100ms ease-out';
        btn.style.transform = `translate3d(${attractX}px, ${attractY}px, 0)`;

        if (text) {
          // Parallax depth effect for text inside button
          const textX = dx * 0.15;
          const textY = dy * 0.15;
          text.style.transition = 'transform 100ms ease-out';
          text.style.transform = `translate3d(${textX}px, ${textY}px, 0)`;
        }
      } else {
        resetBtn();
      }
    });

    btn.addEventListener('mouseleave', resetBtn);

    function resetBtn() {
      btn.style.transition = `transform ${resetTime}ms cubic-bezier(0.25, 0.8, 0.25, 1)`;
      btn.style.transform = 'translate3d(0px, 0px, 0)';
      
      if (text) {
        text.style.transition = `transform ${resetTime}ms cubic-bezier(0.25, 0.8, 0.25, 1)`;
        text.style.transform = 'translate3d(0px, 0px, 0)';
      }
    }
  });
}

/* ==========================================================================
   6. SCROLL REVEALS & STATS TICKING (INTERSECTION OBSERVER)
   ========================================================================== */
function initScrollReveal() {
  // Reveal animations configurations
  const revealElements = document.querySelectorAll('.reveal-item');
  
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal-visible');
        observer.unobserve(entry.target); // Unobserve to trigger only once
      }
    });
  }, {
    root: null,
    threshold: 0.15,
    rootMargin: '0px 0px -50px 0px'
  });

  revealElements.forEach(el => {
    revealObserver.observe(el);
  });

  // Ticking stats numbers observer logic
  const statsElements = document.querySelectorAll('.stat-number');
  
  const statsObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, {
    root: null,
    threshold: 0.5
  });

  statsElements.forEach(el => {
    statsObserver.observe(el);
  });

  function animateCounter(el) {
    const target = parseFloat(el.getAttribute('data-target'));
    const decimals = parseInt(el.getAttribute('data-decimals')) || 0;
    const duration = 2000; // Counter total speed (in ms)
    const startTime = performance.now();

    function updateCounter(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing out quadratic function
      const easeProgress = progress * (2 - progress);
      const currentValue = easeProgress * target;
      
      el.textContent = currentValue.toFixed(decimals);

      if (progress < 1) {
        requestAnimationFrame(updateCounter);
      } else {
        el.textContent = target.toFixed(decimals);
      }
    }

    requestAnimationFrame(updateCounter);
  }
}

/* ==========================================================================
   7. FORM HANDLING & GRAPHIC RESPONSIVE ACTIONS
   ========================================================================== */
function initContactForm() {
  const form = document.getElementById('newsletter-form');
  const message = document.getElementById('form-message');
  
  if (!form || !message) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('.cta-input');
    const email = input.value.trim();

    if (email) {
      // Simulate API submit request
      message.className = 'form-feedback success';
      message.textContent = 'Verifying secure node connection... Success!';
      input.value = '';

      setTimeout(() => {
        message.textContent = 'Welcome to AETHER. Check your inbox for coordinates.';
      }, 1500);
    } else {
      message.className = 'form-feedback error';
      message.textContent = 'Please enter a valid email address.';
    }
  });
}
