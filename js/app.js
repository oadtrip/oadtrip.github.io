// OadTrip Client-Side Application
// Configure Web3Forms / Formspree endpoint when ready to route leads to info@oadtrip.com
const OADTRIP_CONFIG = {
  endpoint: "https://api.web3forms.com/submit",
  accessKey: "YOUR_WEB3FORMS_ACCESS_KEY",
  recipientEmail: "info@oadtrip.com"
};

document.addEventListener("DOMContentLoaded", () => {
  // Active nav link by current filename
  const currentPage = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll(".nav-links a").forEach(a => {
    const href = (a.getAttribute("href") || "").split("#")[0].toLowerCase();
    a.classList.toggle("active", href === currentPage);
  });

  // Hero Slider
  const track = document.getElementById("heroTrack");
  const dots = Array.from(document.querySelectorAll(".hero-dot"));
  let slideIdx = 0;
  function goSlide(i) {
    slideIdx = (i + dots.length) % dots.length;
    if (track) track.style.transform = `translateX(-${slideIdx * 100}%)`;
    dots.forEach((d, idx) => d.classList.toggle("active", idx === slideIdx));
  }
  dots.forEach((d, idx) => d.addEventListener("click", () => goSlide(idx)));
  setInterval(() => goSlide(slideIdx + 1), 5000);

  // Departure Date Guard (no past dates)
  const dateInput = document.getElementById("departureDate");
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const minDate = `${yyyy}-${mm}-${dd}`;
  if (dateInput) {
    dateInput.min = minDate;
    dateInput.addEventListener("change", () => {
      if (dateInput.value && dateInput.value < minDate) {
        dateInput.value = minDate;
        alert("Past dates are not allowed. Reset to today.");
      }
    });
  }

  // Traveler Steppers & Child Ages
  const counts = { adults: 2, children: 0, infants: 0 };
  const childAgesWrap = document.getElementById("childAgesWrap");

  function renderChildAges() {
    if (!childAgesWrap) return;
    childAgesWrap.innerHTML = "";
    for (let i = 0; i < counts.children; i++) {
      const box = document.createElement("div");
      box.className = "field";
      box.innerHTML = `<label>Child ${i + 1} Age</label>
        <select name="childAge_${i + 1}">
          ${Array.from({ length: 11 }, (_, k) => k + 2)
            .map(age => `<option value="${age} yrs">${age} yrs</option>`).join("")}
        </select>`;
      childAgesWrap.appendChild(box);
    }
  }

  document.querySelectorAll("[data-stepper]").forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.stepper;
      const delta = Number(btn.dataset.delta);
      const minVal = key === "adults" ? 1 : 0;
      const maxVal = key === "adults" ? 20 : key === "children" ? 12 : 8;
      counts[key] = Math.min(maxVal, Math.max(minVal, counts[key] + delta));
      const el = document.getElementById(`count_${key}`);
      if (el) el.textContent = counts[key];
      if (key === "children") renderChildAges();
    });
  });

  // Step 3 Chips (Single-select for package/age, Multi-select for land/tourType)
  document.querySelectorAll(".chips").forEach(group => {
    const mode = group.dataset.mode; // "single" | "multi"
    group.addEventListener("click", e => {
      const chip = e.target.closest(".chip-btn");
      if (!chip) return;
      e.stopPropagation();
      if (mode === "single") {
        group.querySelectorAll(".chip-btn").forEach(c => {
          c.classList.remove("selected");
          c.setAttribute("aria-pressed", "false");
        });
        chip.classList.add("selected");
        chip.setAttribute("aria-pressed", "true");
      } else {
        const next = !chip.classList.contains("selected");
        chip.classList.toggle("selected", next);
        chip.setAttribute("aria-pressed", String(next));
      }
    });
  });

  // Wizard Step Navigation
  const steps = Array.from(document.querySelectorAll(".wizard-step"));
  const bars = Array.from(document.querySelectorAll("#wizardProgress span"));
  let currentStep = 0;

  function showStep(idx) {
    currentStep = Math.max(0, Math.min(steps.length - 1, idx));
    steps.forEach((s, i) => s.classList.toggle("active", i === currentStep));
    bars.forEach((b, i) => b.classList.toggle("active", i <= currentStep));
  }

  document.getElementById("toStep2")?.addEventListener("click", () => {
    const to = document.getElementById("destTo")?.value.trim();
    const email = document.getElementById("travelerEmail")?.value.trim();
    const phone = document.getElementById("travelerPhone")?.value.trim();
    if (!to || !email || !phone) {
      alert("Please fill Destination, Email ID, and Phone No.");
      return;
    }
    if (dateInput && dateInput.value && dateInput.value < minDate) {
      alert("Please select today or a future departure date.");
      return;
    }
    showStep(1);
  });

  document.getElementById("backTo1")?.addEventListener("click", () => showStep(0));
  document.getElementById("toStep3")?.addEventListener("click", () => {
    const name = document.getElementById("travelerName")?.value.trim();
    if (!name) {
      alert("Please enter your Name.");
      return;
    }
    showStep(2);
  });
  document.getElementById("backTo2")?.addEventListener("click", () => showStep(1));

  // Wizard Submit
  const wizardForm = document.getElementById("planTripForm");
  wizardForm?.addEventListener("submit", async e => {
    e.preventDefault();
    const selectedChips = modeGroup =>
      Array.from(document.querySelectorAll(`.chips[data-group="${modeGroup}"] .chip-btn.selected`))
        .map(c => c.textContent.trim());

    const childAges = Array.from(childAgesWrap?.querySelectorAll("select") || []).map(s => s.value);
    const payload = {
      destination: document.getElementById("destTo")?.value.trim(),
      departureCity: document.getElementById("destFrom")?.value.trim(),
      departureDate: dateInput?.value || "Flexible",
      days: document.getElementById("tripDays")?.value || "1",
      adults: counts.adults,
      children: counts.children,
      childAges,
      infants: counts.infants,
      email: document.getElementById("travelerEmail")?.value.trim(),
      phone: document.getElementById("travelerPhone")?.value.trim(),
      name: document.getElementById("travelerName")?.value.trim(),
      hotelCategory: document.querySelector('input[name="hotel"]:checked')?.value || "Not selected",
      budget: document.getElementById("tripBudget")?.value || "Flexible",
      packageType: selectedChips("packageType").join(", "),
      ageGroup: selectedChips("ageGroup").join(", "),
      landPackage: selectedChips("land").join(", "),
      tourType: selectedChips("tourType").join(", "),
      requirements: document.getElementById("tripNotes")?.value.trim() || ""
    };

    // Save local backup
    const saved = JSON.parse(localStorage.getItem("oadtrip_inquiries") || "[]");
    saved.push({ ...payload, createdAt: new Date().toISOString() });
    localStorage.setItem("oadtrip_inquiries", JSON.stringify(saved));

    let sentRemote = false;
    if (OADTRIP_CONFIG.accessKey && OADTRIP_CONFIG.accessKey !== "YOUR_WEB3FORMS_ACCESS_KEY") {
      try {
        const res = await fetch(OADTRIP_CONFIG.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            access_key: OADTRIP_CONFIG.accessKey,
            subject: `OadTrip Inquiry: ${payload.destination} (${payload.name})`,
            replyto: payload.email,
            ...payload
          })
        });
        const data = await res.json();
        sentRemote = Boolean(res.ok && data.success);
      } catch (_) {
        sentRemote = false;
      }
    }

    const resultBox = document.getElementById("wizardResult");
    if (resultBox) {
      resultBox.innerHTML = `
        <div style="padding:16px;border-radius:12px;background:#f0fdfa;border:1px solid #99f6e4;color:#115e59;">
          <strong>Trip request captured for ${payload.name}!</strong><br/>
          ${sentRemote
            ? `Sent to ${OADTRIP_CONFIG.recipientEmail}.`
            : `Saved locally in browser. Add your Web3Forms key in <code>js/app.js</code> to deliver emails to ${OADTRIP_CONFIG.recipientEmail}.`}
        </div>`;
    }
  });

  // Gallery Lightbox
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  document.querySelectorAll(".gallery-item").forEach(btn => {
    btn.addEventListener("click", () => {
      if (lightboxImg) lightboxImg.src = btn.dataset.img;
      lightbox?.classList.add("open");
    });
  });
  lightbox?.addEventListener("click", () => lightbox.classList.remove("open"));

  // Quick Inquiry Modal
  const modal = document.getElementById("inquiryModal");
  document.querySelectorAll("[data-open-modal]").forEach(btn => {
    btn.addEventListener("click", e => {
      e.preventDefault();
      modal?.classList.add("open");
    });
  });
  document.getElementById("closeModal")?.addEventListener("click", () => modal?.classList.remove("open"));

  // Chatbot
  const chatForm = document.getElementById("chatForm");
  const chatBody = document.getElementById("chatBody");
  chatForm?.addEventListener("submit", e => {
    e.preventDefault();
    const input = document.getElementById("chatInput");
    const msg = input?.value.trim();
    if (!msg || !chatBody) return;
    chatBody.innerHTML += `<div class="chat-msg user">${msg}</div>`;
    input.value = "";
    const reply = "Thanks! Call +91 9772053398, email info@oadtrip.com, or complete the Plan My Trip wizard above.";
    chatBody.innerHTML += `<div class="chat-msg bot">${reply}</div>`;
    chatBody.scrollTop = chatBody.scrollHeight;
  });
});
