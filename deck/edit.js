// Edit mode for the Unsleep deck: change any text, speaker note or picture in the browser.
// Press E or the Edit button; slides become editable and the arrow keys stop changing slides.
// The toolbar moves between slides, adds bold or italic, duplicates or deletes a slide, and swaps pictures.
// Save writes a clean index.html: straight over the file in Chrome or Edge, otherwise as a download.
// PDF opens the print dialog, where Save as PDF gives one slide per page.
(function () {
  const body = document.body;
  const panel = document.querySelector(".notes-panel");
  const bar = document.createElement("div");
  bar.className = "edit-ui edit-bar";
  const buttons = [["edit", "Edit"], ["prev", "‹ Prev"], ["next", "Next ›"], ["bold", "Bold"], ["italic", "Italic"],
    ["dup", "Duplicate slide"], ["del", "Delete slide"], ["save", "Save"], ["pdf", "PDF"]];
  bar.innerHTML = buttons.map(function (b) {
    return '<button type="button" data-act="' + b[0] + '"' + (b[0] === "edit" || b[0] === "pdf" ? "" : " data-edit-only") + ">" + b[1] + "</button>";
  }).join("") + '<span class="edit-status" aria-live="polite"></span>';
  body.appendChild(bar);
  const status = bar.querySelector(".edit-status");
  let timer = 0, handle = null, dirty = false;

  function say(text) {
    status.textContent = text;
    clearTimeout(timer);
    timer = setTimeout(function () { status.textContent = ""; }, 4000);
  }
  const active = function () { return document.querySelector(".slide.active"); };

  function toggle(on) {
    body.classList.toggle("editing", on);
    document.querySelectorAll(".slide").forEach(function (s) {
      s.contentEditable = on ? "true" : "false";
      const foot = s.querySelector(".foot");
      if (foot) foot.contentEditable = "false";
    });
    panel.contentEditable = on ? "true" : "false";
    panel.classList.toggle("open", on);
    bar.querySelector('[data-act="edit"]').textContent = on ? "Done" : "Edit";
    if (on) say("Click any text to change it. Double-click a picture to replace it");
  }

  function clean() {
    const doc = document.documentElement.cloneNode(true);
    doc.querySelectorAll(".edit-ui, .foot").forEach(function (n) { n.remove(); });
    doc.querySelectorAll("[contenteditable]").forEach(function (n) { n.removeAttribute("contenteditable"); });
    doc.querySelectorAll(".slide").forEach(function (s) { s.classList.remove("active"); s.removeAttribute("aria-hidden"); });
    doc.querySelectorAll("[style='']").forEach(function (n) { n.removeAttribute("style"); });
    const b = doc.querySelector("body");
    b.classList.remove("editing");
    if (!b.className) b.removeAttribute("class");
    doc.querySelector(".stage").removeAttribute("style");
    doc.querySelector(".hint").removeAttribute("style");
    const notes = doc.querySelector(".notes-panel");
    notes.className = "notes-panel";
    notes.textContent = "";
    doc.dataset.theme = "night";
    const lead = Array.from(document.childNodes).filter(function (n) { return n.nodeType === 8; })
      .map(function (n) { return "<!--" + n.data + "-->\n"; }).join("");
    return lead + "<!doctype html>\n" + doc.outerHTML + "\n";
  }

  async function save() {
    const blob = new Blob([clean()], { type: "text/html" });
    if (window.showSaveFilePicker) {
      try {
        handle = handle || await window.showSaveFilePicker({ suggestedName: "index.html", types: [{ description: "Web page", accept: { "text/html": [".html"] } }] });
        const w = await handle.createWritable();
        await w.write(blob);
        await w.close();
        dirty = false;
        say("Saved");
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "index.html";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    dirty = false;
    say("Downloaded index.html. Put it in the deck folder, replacing the old one");
  }

  function swapPicture(img) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = function () {
      const file = input.files[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = function () { img.src = r.result; dirty = true; };
      r.readAsDataURL(file);
    };
    input.click();
  }

  const acts = {
    edit: function () { toggle(!body.classList.contains("editing")); },
    prev: function () { window.deck.show(window.deck.current() - 1); },
    next: function () { window.deck.show(window.deck.current() + 1); },
    bold: function () { document.execCommand("bold"); },
    italic: function () { document.execCommand("italic"); },
    dup: function () {
      const copy = active().cloneNode(true);
      active().after(copy);
      window.deck.refresh();
      window.deck.show(window.deck.current() + 1);
      toggle(true);
      dirty = true;
    },
    del: function () {
      if (document.querySelectorAll(".slide").length < 2 || !window.confirm("Delete this slide? Use Save afterwards to keep the change")) return;
      const i = window.deck.current();
      active().remove();
      window.deck.refresh();
      window.deck.show(i);
      dirty = true;
    },
    save: save,
    pdf: function () { toggle(false); window.print(); },
  };

  bar.addEventListener("mousedown", function (e) { e.preventDefault(); });
  bar.addEventListener("click", function (e) {
    const b = e.target.closest("button");
    if (b) acts[b.dataset.act]();
  });
  document.addEventListener("input", function (e) {
    dirty = true;
    if (e.target !== panel) return;
    const notes = active().querySelector(".notes");
    if (notes) notes.textContent = panel.innerText;
  });
  document.addEventListener("dblclick", function (e) {
    if (body.classList.contains("editing") && e.target.tagName === "IMG") swapPicture(e.target);
  });
  document.addEventListener("keydown", function (e) {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
    else if (body.classList.contains("editing") && e.key === "Escape") toggle(false);
    else if (body.classList.contains("editing") && mod && e.key === "ArrowRight") acts.next();
    else if (body.classList.contains("editing") && mod && e.key === "ArrowLeft") acts.prev();
    else if (!body.classList.contains("editing") && !mod && !e.altKey && (e.key === "e" || e.key === "E")) toggle(true);
  });
  window.addEventListener("beforeunload", function (e) { if (dirty) e.preventDefault(); });
})();
