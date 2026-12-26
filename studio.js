"use strict";

function createStudio() {
  const panel = $("#panel"), body = $("#panelBody"), launcher = $("#launcher");
  let orbit;
  const home = { id: "home", name: "Home" };
  const spaces = () => [home, ...state.spaces];
  const workspace = () => spaces().find(space => space.id === activeSpace) || home;
  const paths = {
    home: "m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z",
    work: "M9 7V4h6v3M5 7h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM3 12q9 4 18 0m-9 1v3",
    study: "m2 9 10-5 10 5-10 5Zm4 2v6q6 5 12 0v-6m4-2v7",
    folder: "M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"
  };
  let today = dateKey(), selectedDay = today;
  let lastSpace = "home";
  try { lastSpace = localStorage.getItem("astraLastSpace") || "home"; } catch {}
  if (state.layout === "astra" && spaces().some(space => space.id === lastSpace)) activeSpace = lastSpace;

  function el(tag, text, className) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function button(text, action, className) {
    const item = el("button", text, className);
    item.type = "button";
    item.addEventListener("click", action);
    return item;
  }

  function input(label, value, length) {
    const field = el("input");
    field.setAttribute("aria-label", label);
    field.placeholder = label;
    field.maxLength = length;
    field.value = value;
    field.required = true;
    return field;
  }

  function show(title, ...children) {
    closeEngineMenu();
    closeSearchSuggestions();
    $("#panelTitle").textContent = title;
    body.replaceChildren(...children);
    if (!panel.open) panel.showModal();
  }

  function formFor(label, action, ...inputs) {
    const form = el("form");
    const submit = el("button", label, "primary");
    submit.type = "submit";
    form.append(...inputs, submit);
    form.addEventListener("submit", event => {
      event.preventDefault();
      action();
    });
    return form;
  }

  async function persist() {
    if (!await saveState()) showToast("Changes could not be saved in this browser");
  }

  function refresh() {
    const list = $("#spaceList");
    list.replaceChildren();
    for (const space of spaces()) {
      const current = space.id === activeSpace;
      const item = button("", () => current ? manageSpace() : switchSpace(space.id));
      item.append(svg(paths[space.id] || paths.folder), el("span", space.name));
      item.setAttribute("aria-pressed", String(current));
      item.title = current ? "Manage workspaces" : space.name;
      list.append(item);
      if (current) list.scrollLeft = item.offsetLeft - list.offsetLeft - 16;
    }
    for (const id of WIDGETS) {
      const item = document.getElementById(id);
      item.hidden = !state.widgets.includes(id);
      if (id === "ambience" && item.hidden) audio.stop();
      item.style.order = state.widgets.indexOf(id);
    }
    $("#board").hidden = !state.widgets.length;
    planner();
  }

  function switchSpace(id) {
    flushNote();
    activeSpace = id;
    lastSpace = id;
    try { localStorage.setItem("astraLastSpace", id); } catch {}
    selectedDay = today;
    elements.quickNote.value = desk().note;
    $("#planText").value = "";
    $("#taskInput").value = "";
    elements.searchInput.value = "";
    closeSearchSuggestions();
    refresh();
    renderTasks();
    renderShortcuts();
    applyBackground();
  }

  function manageSpace(edit = workspace()) {
    const isHome = edit?.id === "home";
    const name = input("Workspace name", isHome ? "" : edit?.name || "", 20);
    const error = el("small", "", "feedback");
    const submit = formFor(edit ? "Rename" : "Create workspace", () => {
      const value = name.value.trim();
      if (!value || spaces().some(s => s.id !== edit?.id && s.name.toLowerCase() === value.toLowerCase())) {
        error.textContent = "Choose a unique workspace name.";
        return;
      }
      if (edit) edit.name = value;
      else {
        const space = { id: crypto.randomUUID(), name: value, scene: "orbit", shortcuts: [], tasks: [], note: "", stacks: [] };
        state.spaces.push(space);
        switchSpace(space.id);
      }
      panel.close();
      refresh();
      void persist();
    }, name, error);
    const choices = el("div", undefined, "rows");
    for (const s of spaces()) choices.append(button(s.name, () => { panel.close(); switchSpace(s.id); }));
    const items = [el("p", "Each workspace keeps its own links, tasks, note, scene and tab collections.")];
    if (!isHome && (edit || state.spaces.length < 7)) items.push(submit);
    if (edit && !isHome) items.push(button("Delete workspace", () => {
      show("Delete " + edit.name + "?", el("p", "This removes the workspace and all its saved contents."),
        button("Cancel", () => panel.close()), button("Delete permanently", () => {
          switchSpace("home");
          state.spaces = state.spaces.filter(s => s.id !== edit.id);
          panel.close();
          refresh();
          void persist();
        }, "danger"));
    }, "danger"));
    if (state.spaces.length >= 7 && !edit) items.push(el("p", "Eight workspaces are already in use. Select one to manage it."));
    items.push(choices);
    if (edit && state.spaces.length < 7) items.push(button("+ New workspace", () => manageSpace(null)));
    show(edit ? "Workspaces" : "New workspace", ...items);
    if (name.isConnected) name.focus();
  }

  function scene(name) {
    const world = ["orbit", "ember", "tidal"].includes(name);
    elements.root.classList.toggle("planet", world && state.layout === "astra");
    $("#worldName").textContent = SCENES[name];
    $("#globe").setAttribute("aria-label", SCENES[name] + ". Drag or use arrow keys to spin.");
    const visible = world && state.layout === "astra";
    if (visible && !orbit) orbit = createOrbit();
    orbit?.(visible, state.shootingStars);
    quiet(elements.root.classList.contains("quiet-view"));
  }

  function quiet(active) {
    const parent = $(active && elements.root.classList.contains("planet") ? "#quietSky" : ".orbital");
    const system = $(".system");
    if (system.parentElement !== parent) parent.prepend(system);
  }

  function layout(astra) {
    if (!astra) audio.stop();
    const id = astra && spaces().some(s => s.id === lastSpace) ? lastSpace : "home";
    if (activeSpace !== id) {
      flushNote();
      activeSpace = id;
      elements.quickNote.value = desk().note;
      renderShortcuts();
      renderTasks();
      refresh();
    }
  }

  function shift(day, amount) {
    const date = new Date(day + "T12:00:00");
    date.setDate(date.getDate() + amount);
    return dateKey(date);
  }

  function selectDay(day) {
    selectedDay = day;
    planner();
  }

  function planner() {
    const date = new Date(selectedDay + "T12:00:00");
    const week = $("#week");
    const tasks = desk().tasks;
    $("#today").textContent = selectedDay === today ? "Today" : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    week.replaceChildren();
    const first = shift(selectedDay, -((date.getDay() + 6) % 7));
    for (let i = 0; i < 7; i++) {
      const day = shift(first, i);
      const when = new Date(day + "T12:00:00");
      const item = button("", () => {
        selectDay(day);
        $("#week [aria-pressed=true]").focus({ preventScroll: true });
      });
      item.setAttribute("aria-label", when.toDateString());
      item.setAttribute("aria-pressed", String(selectedDay === day));
      item.classList.toggle("planned", tasks.some(t => (t.day || today) === day && !t.done));
      item.append(el("small", when.toLocaleDateString(undefined, {weekday:"short"}).slice(0, 2)), el("span", when.getDate()));
      week.append(item);
    }
    const agenda = $("#agenda");
    agenda.replaceChildren();
    const visible = tasks.filter(task => (task.day || today) === selectedDay);
    for (const task of visible) {
      const row = el("div", undefined, "agenda-row");
      const check = el("input");
      check.type = "checkbox";
      check.checked = task.done;
      check.setAttribute("aria-label", "Complete " + task.text);
      check.addEventListener("change", () => {
        task.done = check.checked;
        void saveTasks();
      });
      const edit = button(task.text, () => editTask(task));
      edit.title = "Edit " + task.text;
      row.append(check, edit);
      if (!task.done) {
        const play = button("", () => focusOn(task), "task-start");
        play.title = "Focus on " + task.text;
        play.setAttribute("aria-label", play.title);
        play.append(svg("M6 4v16l13-8Z"));
        row.append(play);
      }
      agenda.append(row);
    }
    const target = $("#target");
    target.replaceChildren(new Option("Open focus", ""));
    for (const task of tasks.filter(t => !t.done)) target.add(new Option(task.text, task.id));
    if (state.focusTask) {
      const linked = state.focusTask;
      const local = linked.space === activeSpace && tasks.some(t => t.id === linked.id && !t.done);
      if (!local) target.add(new Option(linked.text, "_linked"));
      target.value = local ? linked.id : "_linked";
    }
    target.disabled = state.focus.running;
  }

  function addTask(text) {
    if (!text.trim()) return $("#planText").focus();
    if (desk().tasks.length >= MAX_TASKS) return showToast("Clear completed tasks to make room");
    desk().tasks.push({ id: crypto.randomUUID(), text: text.trim().slice(0, 120), done: false, day: selectedDay });
    $("#planText").value = "";
    void saveTasks();
    $("#agenda").scrollTop = $("#agenda").scrollHeight;
  }

  function editTask(task) {
    const name = input("Task", task.text, 120);
    const day = input("Date", task.day || today, 10);
    day.type = "date";
    day.min = "1900-01-01";
    day.max = "9999-12-31";
    const submit = formFor("Save task", () => {
      if (!name.value.trim()) return;
      task.text = name.value.trim();
      selectedDay = task.day = day.value;
      if (state.focusTask?.id === task.id) state.focusTask.text = task.text;
      panel.close();
      void saveTasks();
    }, name, day);
    show("Edit task", submit, button("Delete task", () => {
      desk().tasks = desk().tasks.filter(item => item.id !== task.id);
      panel.close();
      void saveTasks();
    }, "danger"));
    name.focus();
  }

  function link(task) {
    state.focusTask = task ? { space: activeSpace, id: task.id, text: task.text } : null;
    planner();
  }

  function focusOn(task) {
    if (state.focus.running) return showToast("Pause your current session first");
    if (!state.focus.completed && state.focus.remaining < state.focus.total) {
      show("Replace paused session?", el("p", "Starting this task will reset your paused timer."),
        button("Keep paused session", () => panel.close()),
        button("Start new session", () => {
          panel.close();
          state.focus.remaining = state.focus.total;
          focusOn(task);
        }, "primary"));
      return;
    }
    link(task);
    state.focus.remaining = state.focus.total;
    void toggleFocus();
    setQuietView(true);
  }

  function timer(progress) {
    const { running, completed, remaining, total } = state.focus;
    const label = running ? "Pause" : !completed && remaining < total ? "Resume" : "Start";
    $("#digits").textContent = elements.focusTime.textContent;
    $("#elapsed").style.strokeDashoffset = progress;
    $("#target").disabled = running;
    if ($("#start span").textContent !== label) {
      $("#start span").textContent = label;
      $("#start path").setAttribute("d", running ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M6 4v16l13-8Z");
    }
  }

  function statistics() {
    const chart = el("div", undefined, "chart");
    const days = Array.from({ length: 7 }, (_,i) => shift(today, i - 6));
    const totals = days.map(day => state.sessions.reduce((sum, item) =>
      sum + (dateKey(new Date(item.end)) === day ? item.minutes : 0), 0));
    const maximum = Math.max(25, ...totals);
    days.forEach((day, i) => {
      const col = el("div");
      const bar = el("i");
      bar.style.height = (totals[i] * 96 / maximum + 3) + "px";
      col.append(el("small", totals[i]), bar, el("small", new Date(day + "T12:00").toLocaleDateString(undefined, { weekday: "short" })));
      chart.append(col);
    });
    const recent = state.sessions.slice(0, 8).map(item => {
      const line = el("div", undefined, "split-line");
      line.append(el("span", item.task || "Open focus"), el("small", new Date(item.end).toLocaleDateString() + " · " + item.minutes + "m"));
      return line;
    });
    show("Focus history", el("p", totals.reduce((a,b) => a+b, 0) + " minutes in the last seven days"), chart, ...recent);
  }

  function arrange() {
    const rows = el("div", undefined, "rows");
    const move = (id, index) => {
      state.widgets = state.widgets.filter(key => key !== id);
      if (index >= 0) state.widgets.splice(index, 0, id);
      refresh();
      void persist();
      arrange();
    };
    for (const id of new Set([...state.widgets, ...WIDGETS])) {
      const index = state.widgets.indexOf(id);
      const row = el("div", undefined, "split-line");
      const name = document.getElementById(id).dataset.widget;
      row.append(el("span", name));
      if (index > 0) row.append(button("Move up", () => move(id, index - 1)));
      row.append(button(index < 0 ? "Show" : "Hide", () => move(id, index < 0 ? 3 : -1)));
      rows.append(row);
    }
    show("Edit widgets", rows, button("Restore defaults", () => {
      state.widgets = [...WIDGETS];
      refresh();
      void persist();
      arrange();
    }));
  }

  function library() {
    const list = el("div", undefined, "rows");
    const stacks = desk().stacks;
    for (const stack of stacks) {
      const row = button("", () => {
        const links = stack.tabs.map(tab => {
          const anchor = el("a", tab.title);
          anchor.href = tab.url;
          anchor.title = tab.url;
          anchor.rel = "noreferrer";
          return anchor;
        });
        const rows = el("div", undefined, "rows links");
        rows.append(...links);
        const actions = [button("Back to saved tabs", library)];
        if (webext?.tabs) actions.push(button("Open all " + links.length + " tabs", async event => {
          event.currentTarget.disabled = true;
          try {
            for (const tab of stack.tabs) await webext.tabs.create({ url: tab.url, active: false });
            panel.close();
            showToast("Opened " + links.length + " tabs");
          } catch {
            library();
            showToast("Could not open all tabs");
          }
        }, "primary"));
        actions.push(button("Remove collection", () => {
          show("Remove " + stack.name + "?", button("Cancel", library), button("Remove", () => {
            desk().stacks = stacks.filter(entry => entry !== stack);
            void persist();
            library();
          }, "danger"));
        }, "danger"));
        show(stack.name, rows, ...actions);
      }, "split-line");
      row.append(el("span", stack.name), el("small", stack.tabs.length + " links  ›"));
      list.append(row);
    }
    const error = el("small", "", "feedback");
    const capture = async useWindow => {
      if (stacks.length >= 12) {
        error.textContent = "Remove a collection to save another.";
        return;
      }
      let tabs = desk().shortcuts.map(s => ({ title: s.name, url: s.url }));
      if (useWindow) {
        try {
          if (!await webext.permissions.request({ permissions: ["tabs"] })) {
            error.textContent = "Tab permission was declined. You can still save shortcuts.";
            return;
          }
          tabs = await webext.tabs.query({ currentWindow: true });
        } catch {
          error.textContent = "Could not read the tabs in this window.";
          return;
        }
      }
      const safe = tabs.map(safeTab).filter(Boolean);
      if (!safe.length) {
        error.textContent = "No eligible web pages to save.";
        return;
      }
      const field = input("Collection name", workspace().name + " · " + new Date().toLocaleDateString(), 45);
      const urls = el("div", undefined, "rows links");
      const picks = safe.map(tab => {
        const label = el("label");
        const box = el("input");
        box.type = "checkbox";
        box.checked = true;
        label.title = tab.url;
        label.append(box, el("span", tab.title));
        urls.append(label);
        return box;
      });
      const problem = el("small", "", "feedback");
      show("Save collection", el("p", "Only the selected URLs and titles will be saved locally. Your tabs stay open."),
        formFor("Save collection", () => {
          const tabs = safe.filter((_, i) => picks[i].checked);
          if (!tabs.length || tabs.length > 50 || !field.value.trim()) {
            problem.textContent = "Name the collection and select 1–50 links.";
            return;
          }
          stacks.unshift({ name: field.value.trim(), tabs });
          void persist();
          library();
        }, field, urls, problem));
      field.select();
    };
    const controls = [button("Save shortcuts", () => capture(false))];
    if (webext?.tabs && webext?.permissions) controls.unshift(button("Save current window", () => capture(true), "primary"));
    show("Saved tabs", el("p", webext?.tabs
      ? "Save a window or your shortcuts to this workspace. Private and internal pages are excluded."
      : "Save shortcuts as a collection. Install the Firefox extension to capture and reopen entire windows."),
      list, ...controls, error);
  }

  function soundscapes() {
    const tracks = ["Cabin rain", "Ocean waves", "Hearth"];
    const clips = ["rain", "waves", "fire"].map(name => {
      const clip = new Audio();
      clip.preload = "none";
      clip.loop = true;
      clip.src = "sounds/" + name + ".ogg";
      return clip;
    });
    let selected = 0, playing = false, levels = [.55, 0, 0];
    const wave = $("#wave");
    for (let i = 0; i < 38; i++) {
      const bar = el("i");
      bar.style.height = 10 + Math.abs(Math.sin(i * 35) * Math.sin(i * .49)) * 90 + "%";
      bar.style.animationDelay = -i * .23 + "s";
      wave.append(bar);
    }
    function sync() {
      const mix = levels.filter(Boolean).length > 1;
      const title = mix ? "Custom mix" : tracks[selected];
      $("#trackTitle").textContent = title;
      $("#ambience").dataset.track = selected;
      $("#ambience").classList.toggle("playing", playing);
      $("#listen").setAttribute("aria-label", playing ? "Pause ambience" : "Play ambience");
      $("#listen path").setAttribute("d", playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8Z");
      clips.forEach((clip, i) => {
        clip.volume = levels[i];
        if (!playing || !levels[i]) clip.pause();
        else if (clip.paused) clip.play().catch(error => {
          if (error.name === "AbortError") return;
          stop();
          showToast("Audio playback is unavailable");
        });
      });
    }
    function stop() { playing = false; sync(); }
    function toggle() {
      if (!levels.some(Boolean)) levels[selected] = .55;
      playing = !playing;
      sync();
    }
    function step(n) {
      selected = (selected + n + clips.length) % clips.length;
      levels = clips.map((_, i) => selected === i ? .55 : 0);
      sync();
    }
    function mixer() {
      const rows = tracks.map((title, i) => {
        const row = el("label", undefined, "split-line");
        const slider = el("input");
        slider.type = "range";
        slider.value = levels[i] * 100;
        slider.addEventListener("input", () => {
          levels[i] = Number(slider.value) / 100;
          selected = Math.max(0, levels.findIndex(Boolean));
          if (!levels.some(Boolean)) playing = false;
          sync();
          play.textContent = playing ? "Pause" : "Play mix";
        });
        row.append(el("span", title), slider);
        return row;
      });
      const play = button(playing ? "Pause" : "Play mix", () => { toggle(); mixer(); }, "primary");
      show("Sound mixer", ...rows, play);
    }
    $("#mix").addEventListener("click", mixer);
    $("#listen").addEventListener("click", toggle);
    $("#nextTrack").addEventListener("click", () => step(1));
    $("#prevTrack").addEventListener("click", () => step(-1));
    sync();
    return { stop, toggle, mixer };
  }
  const audio = soundscapes();

  const query = $("#commandQuery"), results = $("#commands");
  let choices = [], cursor = 0;
  function choose(index) {
    if (!choices[index]) return;
    launcher.close();
    choices[index].run();
  }

  function highlight(index) {
    if (!choices.length) return;
    cursor = (index + choices.length) % choices.length;
    Array.from(results.children).forEach((row, i) => row.setAttribute("aria-selected", String(i === cursor)));
    const current = results.children[cursor];
    query.setAttribute("aria-activedescendant", current.id);
    current.scrollIntoView({ block: "nearest" });
  }

  function filter() {
    const term = query.value.trim().toLowerCase();
    const commands = [];
    function add(label, kind, run) {
      if (term.split(/\s+/).every(word => (label + " " + kind).toLowerCase().includes(word))) commands.push({ label, kind, run });
    }
    add("New workspace", "Create", () => manageSpace(null));
    add("Saved tabs", "Library", library);
    add("Open quick note", "Write", () => $("#notePanel").showPopover());
    add("Focus timer", "Timer", () => $("#focusPanel").showPopover());
    add("Mix ambient sounds", "Audio", audio.mixer);
    add("Play or pause sound", "Audio", audio.toggle);
    add("Enter quiet view", "View", () => setQuietView(true));
    add("Open tasks", "Planner", () => $("#taskPanel").showPopover());
    add("Focus history", "Insights", statistics);
    add("Edit widgets", "Settings", arrange);
    if (desk().shortcuts.length < MAX_SHORTCUTS) add("Add shortcut", "Create", () => openShortcutDialog());
    add("Bookmarks", "Browser", () => openDrawer("bookmarks"));
    add("Customize", "Settings", () => openDrawer("settings"));
    for (const space of spaces()) {
      add(space.name, "Workspace", () => switchSpace(space.id));
      for (const shortcut of desk(space.id).shortcuts) {
        add(shortcut.name, space.name + " · Shortcut", () => location.assign(normalizeAddress(shortcut.url)));
      }
      for (const task of desk(space.id).tasks.filter(t => !t.done)) {
        add(task.text, space.name + " · Focus", () => {
          if (activeSpace !== space.id) switchSpace(space.id);
          focusOn(task);
        });
      }
      for (const stack of desk(space.id).stacks) {
        for (const tab of stack.tabs) add(tab.title, stack.name + " · Saved", () => location.assign(tab.url));
      }
    }
    for (const [id, name] of Object.entries(SCENES)) {
      if (id !== "photo" || backgroundImage) add(name, "Scene", () => {
        desk().scene = id;
        applyBackground();
        void persist();
      });
    }
    if (term) {
      const text = query.value.trim().slice(0, 120);
      commands.push({ label: "Add task “" + text + "”", kind: selectedDay, run: () => addTask(text) });
      commands.push({ label: "Search for “" + text + "”", kind: SEARCH_ENGINES[state.searchEngine].name, run: () => {
        elements.searchInput.value = query.value.trim();
        elements.searchForm.requestSubmit();
      } });
    }
    choices = commands.slice(0, 60);
    results.replaceChildren();
    choices.forEach((command, i) => {
      const item = button("", () => choose(i));
      item.id = "cmd-" + i;
      item.tabIndex = -1;
      item.setAttribute("role", "option");
      item.append(el("span", command.label), el("small", command.kind));
      item.addEventListener("pointermove", () => { if (cursor !== i) highlight(i); });
      results.append(item);
    });
    highlight(0);
  }

  function launch() {
    closeSearchSuggestions();
    closeEngineMenu();
    query.value = "";
    launcher.showModal();
    filter();
    query.focus();
  }

  query.addEventListener("input", filter);
  query.addEventListener("keydown", event => {
    if (event.isComposing || !["ArrowDown", "ArrowUp", "Enter", "Escape"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Escape") launcher.close();
    else if (event.key === "Enter") choose(cursor);
    else highlight(cursor + (event.key === "ArrowDown" ? 1 : -1));
  });
  for (const dialog of [panel, launcher]) {
    $("[data-dismiss]", dialog).addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
      }
    });
  }
  $("#launch").addEventListener("click", launch);
  $("#openCommands").addEventListener("click", launch);
  $("#newSpace").addEventListener("click", () => manageSpace(null));
  $("#library").addEventListener("click", library);
  $("#arrange").addEventListener("click", arrange);
  $("#today").addEventListener("click", () => selectDay(today));
  $("#prevWeek").addEventListener("click", () => selectDay(shift(selectedDay, -7)));
  $("#nextWeek").addEventListener("click", () => selectDay(shift(selectedDay, 7)));
  $("#planForm").addEventListener("submit", event => {
    event.preventDefault();
    addTask($("#planText").value);
  });
  $("#target").addEventListener("change", event => {
    if (event.target.value === "_linked") return;
    link(desk().tasks.find(t => t.id === event.target.value));
    void persist();
  });
  $("#start").addEventListener("click", toggleFocus);
  $("#restart").addEventListener("click", resetFocus);
  $("#dial").addEventListener("click", () => setQuietView(true));
  $("#stats").addEventListener("click", statistics);
  function checkDate() {
    const now = dateKey();
    if (now === today) return;
    if (selectedDay === today) selectedDay = now;
    today = now;
    planner();
  }
  refresh();
  return { refresh, planner, scene, layout, quiet, timer, launch, editTask, checkDate };
}
