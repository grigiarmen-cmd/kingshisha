// KING SHISHA LOUNGE — Interactive UI Script

document.addEventListener("DOMContentLoaded", () => {
  const navbar = document.querySelector(".navbar");
  const burgerBtn = document.getElementById("burgerBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const navLinks = document.querySelectorAll(".nav-links a");

  // 1. Sticky navbar scroll effect
  const onScroll = () => {
    if (window.scrollY > 36) {
      navbar.classList.add("scrolled");
    } else {
      navbar.classList.remove("scrolled");
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 2. Mobile drawer toggle
  const toggleDrawer = (forceClose = false) => {
    const isOpen = forceClose ? false : !mobileDrawer.classList.contains("open");
    mobileDrawer.classList.toggle("open", isOpen);
    mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    burgerBtn.setAttribute("aria-expanded", String(isOpen));
  };

  burgerBtn.addEventListener("click", () => toggleDrawer());
  mobileDrawer.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("click", () => toggleDrawer(true));
  });

  // 3. Menu filter tabs
  const filterTabs = document.querySelectorAll(".filter-tab");
  const menuCards = document.querySelectorAll(".menu-card");

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const category = tab.dataset.filter;

      filterTabs.forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");

      menuCards.forEach((card) => {
        const match = category === "all" || card.dataset.category === category;
        card.classList.toggle("hidden", !match);
        if (match) {
          card.classList.add("visible");
        }
      });
    });
  });

  // 4. Reservation Modal
  const reserveModal = document.getElementById("reserveModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const modalAreaSelect = document.getElementById("modalAreaSelect");

  const openModal = (preferredBooth) => {
    if (preferredBooth && modalAreaSelect) {
      modalAreaSelect.value = preferredBooth;
    }
    reserveModal.classList.add("open");
    reserveModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeModal = () => {
    reserveModal.classList.remove("open");
    reserveModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", () => openModal(btn.dataset.booth));
  });

  closeModalBtn.addEventListener("click", closeModal);
  reserveModal.addEventListener("click", (e) => {
    if (e.target === reserveModal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && reserveModal.classList.contains("open")) {
      closeModal();
    }
  });

  // 5. Default date to today in date inputs
  const today = new Date().toISOString().split("T")[0];
  document.querySelectorAll('input[type="date"]').forEach((input) => {
    input.min = today;
    if (!input.value) input.value = today;
  });

  // 6. Form submission feedback
  const handleReservationSubmit = (form, feedbackEl) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = data.get("name") || "Gast";
      const date = data.get("date");
      const time = data.get("time");
      const guests = data.get("guests");
      const area = data.get("area");

      feedbackEl.textContent = `✓ Danke ${name}! Deine Anfrage für ${guests} (${area}) am ${date} um ${time} Uhr ist eingegangen.`;
      form.reset();
      form.querySelectorAll('input[type="date"]').forEach((inp) => {
        inp.value = today;
      });
    });
  };

  handleReservationSubmit(
    document.getElementById("inlineReserveForm"),
    document.getElementById("inlineFeedback")
  );
  handleReservationSubmit(
    document.getElementById("modalReserveForm"),
    document.getElementById("modalFeedback")
  );

  // 7. Scroll reveal observer
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  // 8. Active nav link highlighting
  const sections = document.querySelectorAll("section[id]");
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute("id");
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
          });
        }
      });
    },
    { rootMargin: "-40% 0px -50% 0px" }
  );

  sections.forEach((sec) => navObserver.observe(sec));
});
