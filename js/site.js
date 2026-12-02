(function () {
  var services = [
    { id: "heren-knippen", name: "Heren knippen", minutes: 30 },
    { id: "wassen-knippen", name: "Wassen & knippen", minutes: 45 },
    { id: "baard", name: "Baard trimmen & verzorgen", minutes: 30 },
    { id: "waxen", name: "Waxen", minutes: 15 },
    { id: "haar-kleuren", name: "Haar kleuren", minutes: 60 },
  ];
  var barbers = {
    kevin: "Kevin",
    enzar: "Enzar",
    mohammed: "Mohammed",
    ali: "Ali",
    "geen-voorkeur": "Geen voorkeur",
  };

  var menu = document.querySelector("[data-menu]");
  var toggle = document.querySelector("[data-menu-toggle]");
  if (menu && toggle) {
    var lines = toggle.querySelector("[data-open]");
    function setOpen(open) {
      menu.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Menu sluiten" : "Menu openen");
      if (lines) lines.setAttribute("data-open", open ? "true" : "false");
      document.documentElement.style.overflow = open ? "hidden" : "";
    }
    toggle.addEventListener("click", function () {
      setOpen(menu.hidden);
    });
    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setOpen(false);
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !menu.hidden) setOpen(false);
    });
    var desktop = window.matchMedia("(min-width: 1080px)");
    desktop.addEventListener("change", function () {
      if (desktop.matches) setOpen(false);
    });
  }

  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var items = document.querySelectorAll("[data-reveal]");
    if (items.length && "IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.setAttribute("data-revealed", "");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.15 },
      );
      items.forEach(function (item) {
        observer.observe(item);
      });
    }
  }

  document.querySelectorAll("[data-contact]").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (form.querySelector("[name=website]").value.trim()) return;
      var data = new FormData(form);
      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var subject = String(data.get("subject") || "").trim();
      var message = String(data.get("message") || "").trim();
      var errors = {};
      if (name.length < 2) errors.name = name ? "Die naam is wel heel kort." : "Vul je naam in.";
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) errors.email = email ? "Dat e-mailadres klopt niet." : "Vul je e-mail in.";
      if (!subject) errors.subject = "Zet er een onderwerp bij.";
      if (message.length < 10) errors.message = message ? "Iets langer graag, een paar woorden is te weinig." : "Schrijf even wat je wilt vragen.";
      form.querySelectorAll(".field-error").forEach(function (node) {
        node.remove();
      });
      form.querySelectorAll("[aria-invalid]").forEach(function (node) {
        node.removeAttribute("aria-invalid");
      });
      var fields = Object.keys(errors);
      if (fields.length) {
        fields.forEach(function (field) {
          var input = form.querySelector("[name=" + field + "]");
          input.setAttribute("aria-invalid", "true");
          var note = document.createElement("p");
          note.className = "field-error";
          note.textContent = errors[field];
          input.parentElement.appendChild(note);
        });
        form.querySelector("[aria-invalid]").focus();
        return;
      }
      var card = form.parentElement;
      var first = name.split(" ")[0];
      card.innerHTML =
        '<p class="ct-successTitle" tabindex="-1">Je bericht is verstuurd</p>' +
        '<p class="ct-successText">Bedankt ' +
        first +
        ". We reageren zo snel we kunnen.</p>" +
        '<button type="button" class="btn btn-outline">Nieuw bericht</button>';
      card.querySelector("button").addEventListener("click", function () {
        location.reload();
      });
      card.querySelector(".ct-successTitle").focus();
    });
  });

  var booking = document.querySelector("[data-booking]");
  if (!booking) return;

  var step = 1;
  var values = { serviceId: "", barberId: "", date: "", time: "", name: "", email: "", phone: "", note: "" };
  var panels = booking.querySelectorAll("[data-step]");
  var progress = booking.querySelectorAll("[data-progress]");
  var title = booking.querySelector("[data-step-title]");
  var count = booking.querySelector("[data-step-count]");
  var back = booking.querySelector("[data-back]");
  var next = booking.querySelector("[data-next]");
  var calendarBox = booking.querySelector("[data-calendar]");
  var slotsBox = booking.querySelector("[data-slots]");
  var summary = booking.querySelector("[data-summary]");
  var errorBox = booking.querySelector("[data-form-error]");
  var titles = ["Kies je behandeling", "Kies je barbier", "Kies datum en tijd", "Je gegevens"];

  function amsterdamNow() {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Amsterdam",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());
    var get = function (type) {
      var found = parts.find(function (part) {
        return part.type === type;
      });
      return found ? found.value : "00";
    };
    return { date: get("year") + "-" + get("month") + "-" + get("day"), minutes: Number(get("hour")) * 60 + Number(get("minute")) };
  }

  function parseDate(iso) {
    var bits = iso.split("-").map(Number);
    return new Date(Date.UTC(bits[0], bits[1] - 1, bits[2]));
  }

  function formatIso(date) {
    return date.toISOString().slice(0, 10);
  }

  function addDays(iso, days) {
    var date = parseDate(iso);
    date.setUTCDate(date.getUTCDate() + days);
    return formatIso(date);
  }

  function weekday(iso) {
    return parseDate(iso).getUTCDay();
  }

  function service() {
    return services.find(function (item) {
      return item.id === values.serviceId;
    });
  }

  function slotsFor(iso, now) {
    var chosen = service();
    if (!chosen) return [];
    var day = weekday(iso);
    if (day === 0 || day === 1) return [];
    var diff = Math.round((parseDate(iso) - parseDate(now.date)) / 86400000);
    if (diff < 0 || diff > 60) return [];
    var open = 9 * 60;
    var last = 17 * 60 - chosen.minutes;
    var earliest = diff === 0 ? now.minutes + 60 : -1;
    var slots = [];
    for (var time = open; time <= last; time += 30) {
      if (time >= earliest) {
        var h = String(Math.floor(time / 60)).padStart(2, "0");
        var m = String(time % 60).padStart(2, "0");
        slots.push(h + ":" + m);
      }
    }
    return slots;
  }

  function longDate(iso) {
    return new Intl.DateTimeFormat("nl-NL", {
      timeZone: "UTC",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(parseDate(iso));
  }

  function monthTitle(iso) {
    return new Intl.DateTimeFormat("nl-NL", { timeZone: "UTC", month: "long", year: "numeric" }).format(parseDate(iso));
  }

  function showStep(nextStep) {
    step = nextStep;
    panels.forEach(function (panel) {
      panel.hidden = Number(panel.getAttribute("data-step")) !== step;
    });
    progress.forEach(function (item) {
      var n = Number(item.getAttribute("data-progress"));
      var state = n === step ? "current" : n < step ? "done" : "todo";
      item.setAttribute("data-state", state);
      if (state === "current") item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
      var button = item.querySelector("button");
      button.disabled = state !== "done";
      item.querySelector(".bk-stepNumber").innerHTML = state === "done" ? checkSvg() : String(n);
    });
    count.textContent = "Stap " + step + " van 4";
    title.textContent = titles[step - 1];
    back.hidden = step === 1;
    next.textContent = step === 4 ? "Afspraak aanvragen" : "Volgende";
    if (step === 3) renderCalendar();
    if (step === 4) renderSummary();
    var panel = booking.querySelector(".bk-panel");
    panel.style.animation = "none";
    void panel.offsetWidth;
    panel.style.animation = "";
  }

  function checkSvg() {
    return '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function selected(name, id) {
    booking.querySelectorAll('[data-choice="' + name + '"]').forEach(function (label) {
      var on = label.getAttribute("data-value") === id;
      label.toggleAttribute("data-selected", on);
      label.querySelector("input").checked = on;
    });
  }

  booking.querySelectorAll("[data-choice]").forEach(function (label) {
    label.querySelector("input").addEventListener("change", function () {
      var name = label.getAttribute("data-choice");
      values[name] = label.getAttribute("data-value");
      selected(name, values[name]);
      if (name === "serviceId") values.time = "";
    });
  });

  var viewMonth = "";

  function renderCalendar() {
    var now = amsterdamNow();
    var chosen = service();
    if (!viewMonth) viewMonth = now.date.slice(0, 7) + "-01";
    var maxDate = addDays(now.date, 60);
    var minMonth = now.date.slice(0, 7);
    var maxMonth = maxDate.slice(0, 7);
    var lead = (weekday(viewMonth) + 6) % 7;
    var countDays = Number(addDays(addDays(viewMonth, 32).slice(0, 7) + "-01", -1).slice(8, 10));
    var html = '<div class="bk-calendar"><div class="bk-calendarHead">';
    html += '<button type="button" class="bk-monthButton" data-month="-1"' + (viewMonth.slice(0, 7) <= minMonth ? " disabled" : "") + ' aria-label="Vorige maand"><svg class="bk-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true" style="transform:scaleX(-1)"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
    html += '<p class="bk-monthTitle">' + monthTitle(viewMonth) + "</p>";
    html += '<button type="button" class="bk-monthButton" data-month="1"' + (viewMonth.slice(0, 7) >= maxMonth ? " disabled" : "") + ' aria-label="Volgende maand"><svg class="bk-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
    html += '</div><table class="bk-grid"><thead><tr>';
    ["ma", "di", "wo", "do", "vr", "za", "zo"].forEach(function (day) {
      html += "<th>" + day + "</th>";
    });
    html += "</tr></thead><tbody>";
    var cells = lead + countDays;
    var rows = Math.ceil(cells / 7) * 7;
    for (var i = 0; i < rows; i++) {
      if (i % 7 === 0) html += "<tr>";
      var dayNum = i - lead;
      if (dayNum < 0 || dayNum >= countDays) html += "<td></td>";
      else {
        var iso = addDays(viewMonth, dayNum);
        var available = chosen && slotsFor(iso, now).length > 0;
        html += '<td><button type="button" class="bk-day" data-date="' + iso + '"';
        if (!available) html += ' aria-disabled="true"';
        if (iso === values.date) html += ' data-selected="true"';
        if (iso === now.date) html += ' data-today="true"';
        html += ">" + Number(iso.slice(8, 10)) + "</button></td>";
      }
      if (i % 7 === 6) html += "</tr>";
    }
    html += "</tbody></table></div>";
    calendarBox.innerHTML = html;
    calendarBox.querySelectorAll("[data-month]").forEach(function (button) {
      button.addEventListener("click", function () {
        var bits = viewMonth.split("-").map(Number);
        var total = bits[0] * 12 + (bits[1] - 1) + Number(button.getAttribute("data-month"));
        viewMonth = Math.floor(total / 12) + "-" + String((total % 12) + 1).padStart(2, "0") + "-01";
        renderCalendar();
      });
    });
    calendarBox.querySelectorAll("[data-date]").forEach(function (button) {
      button.addEventListener("click", function () {
        if (button.getAttribute("aria-disabled") === "true") return;
        values.date = button.getAttribute("data-date");
        values.time = "";
        renderCalendar();
        renderSlots();
      });
    });
    renderSlots();
  }

  function renderSlots() {
    if (!values.date) {
      slotsBox.innerHTML = '<p class="bk-hint">Kies eerst een datum.</p>';
      return;
    }
    var slots = slotsFor(values.date, amsterdamNow());
    var groups = [
      { label: "Ochtend", slots: slots.filter(function (slot) { return slot < "12:00"; }) },
      { label: "Middag", slots: slots.filter(function (slot) { return slot >= "12:00"; }) },
    ].filter(function (group) { return group.slots.length; });
    var html = '<p class="bk-selectedDate">' + longDate(values.date) + "</p>";
    if (!groups.length) {
      html += '<p class="bk-hint">Die dag zit vol, of we zijn dicht. Pak een andere datum.</p>';
    } else {
      groups.forEach(function (group) {
        html += '<div class="bk-slotGroup"><p class="bk-slotGroupLabel">' + group.label + '</p><div class="bk-slots">';
        group.slots.forEach(function (slot) {
          html += '<label class="bk-slot"' + (values.time === slot ? ' data-selected="true"' : "") + ">";
          html += '<input class="bk-radio" type="radio" name="time" value="' + slot + '"' + (values.time === slot ? " checked" : "") + ">" + slot + "</label>";
        });
        html += "</div></div>";
      });
      html += '<p class="bk-hint">Dit is een voorkeur. We laten je nog weten of die tijd kan.</p>';
    }
    slotsBox.innerHTML = html;
    slotsBox.querySelectorAll(".bk-slot").forEach(function (label) {
      label.querySelector("input").addEventListener("change", function () {
        values.time = label.querySelector("input").value;
        slotsBox.querySelectorAll(".bk-slot").forEach(function (item) {
          item.toggleAttribute("data-selected", item === label);
        });
      });
    });
  }

  function renderSummary() {
    var chosen = service();
    summary.querySelector("[data-sum=service]").textContent = chosen ? chosen.name + " · " + (chosen.minutes >= 60 ? "1 uur" : chosen.minutes + " min") : "–";
    summary.querySelector("[data-sum=barber]").textContent = barbers[values.barberId] || "–";
    summary.querySelector("[data-sum=date]").textContent = values.date ? longDate(values.date) : "–";
    summary.querySelector("[data-sum=time]").textContent = values.time || "–";
  }

  function phoneOk(value) {
    var digits = value.replace(/[\s\-().]/g, "");
    return /^0\d{9}$/.test(digits) || /^(\+|00)[1-9]\d{7,13}$/.test(digits);
  }

  function stepError() {
    if (step === 1 && !values.serviceId) return "Kies eerst een behandeling.";
    if (step === 2 && !values.barberId) return "Kies iemand, of 'geen voorkeur'.";
    if (step === 3 && !values.date) return "Kies een dag.";
    if (step === 3 && !values.time) return "Kies een tijd.";
    if (step === 4) {
      values.name = booking.querySelector("[name=name]").value.trim();
      values.email = booking.querySelector("[name=email]").value.trim();
      values.phone = booking.querySelector("[name=phone]").value.trim();
      values.note = booking.querySelector("[name=note]").value.trim();
      if (values.name.length < 2) return "Vul je naam in.";
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(values.email)) return "Dat e-mailadres klopt niet.";
      if (!phoneOk(values.phone)) return "Dat nummer klopt niet. Bijvoorbeeld 06 12345678.";
    }
    return "";
  }

  booking.addEventListener("submit", function (event) {
    event.preventDefault();
    if (booking.querySelector("[name=website]").value.trim()) return;
    var problem = stepError();
    errorBox.hidden = !problem;
    errorBox.textContent = problem;
    if (problem) return;
    if (step < 4) {
      showStep(step + 1);
      return;
    }
    var first = values.name.split(" ")[0];
    var card = booking.querySelector(".bk-card");
    card.classList.add("bk-success");
    card.innerHTML =
      '<span class="bk-successIcon" aria-hidden="true">' + checkSvg() + "</span>" +
      '<h3 class="bk-successTitle" tabindex="-1">Je aanvraag is verstuurd</h3>' +
      '<p class="bk-successText">Bedankt ' + first + ". We bellen of mailen je nog even, dan staat hij vast.</p>" +
      summary.outerHTML +
      '<button type="button" class="btn btn-outline">Nieuwe afspraak</button>';
    card.querySelector("button").addEventListener("click", function () {
      location.href = location.pathname + "#afspraak";
      location.reload();
    });
  });

  back.addEventListener("click", function () {
    if (step > 1) showStep(step - 1);
  });

  booking.querySelectorAll("[data-goto]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (button.disabled) return;
      showStep(Number(button.getAttribute("data-goto")));
    });
  });

  function applyPreset(preset) {
    if (preset.service && services.some(function (item) { return item.id === preset.service; })) {
      values.serviceId = preset.service;
      selected("serviceId", values.serviceId);
    }
    if (preset.barber && barbers[preset.barber]) {
      values.barberId = preset.barber;
      selected("barberId", values.barberId);
    }
    var target = 1;
    if (values.serviceId) target = values.barberId ? 3 : 2;
    showStep(target);
  }

  document.querySelectorAll("[data-book]").forEach(function (link) {
    link.addEventListener("click", function () {
      applyPreset({
        service: link.getAttribute("data-service") || "",
        barber: link.getAttribute("data-barber") || "",
      });
    });
  });

  var params = new URLSearchParams(location.search);
  if (params.get("service") || params.get("barber")) {
    applyPreset({ service: params.get("service") || "", barber: params.get("barber") || "" });
  } else {
    showStep(1);
  }
})();
