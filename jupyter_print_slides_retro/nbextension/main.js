/**
 * print_slides_retro — print a notebook's RISE slideshow to PDF from classic
 * Notebook 6.
 *
 * Groups cells into slide pages using the same slideshow metadata RISE
 * reads (`slide`/`subslide` start a page; `fragment` and untagged cells join
 * the current page, fully revealed), clones the rendered DOM into a preview
 * overlay, and prints just those pages — landscape, one slide per page —
 * via the browser's print dialog. Toggles allow speaker notes and skipped
 * cells to be included.
 */
define([
  'require',
  'jquery',
  'base/js/namespace',
  'base/js/events'
], function (require, $, Jupyter, events) {
  'use strict';

  var ROOT_ID = 'psr-root';
  var ACTIVE_CLASS = 'psr-active';
  var NOTES_SETTING = 'psr:includeNotes';
  var SKIP_SETTING = 'psr:includeSkip';

  /* ---- Settings ----------------------------------------------------------- */

  function getFlag(key) {
    try {
      return window.localStorage.getItem(key) === 'true';
    } catch (err) {
      return false;
    }
  }

  function setFlag(key, value) {
    try {
      window.localStorage.setItem(key, value ? 'true' : 'false');
    } catch (err) {
      /* non-persistent browsers: the toggle still works this session */
    }
  }

  /* ---- Slide grouping ------------------------------------------------------ */

  function slideTypeOf(cell) {
    var slideshow = cell.metadata && cell.metadata.slideshow;
    return (slideshow && slideshow.slide_type) || '-';
  }

  /**
   * Group the notebook's cells into pages the way a RISE slideshow would
   * present them. Both `slide` and `subslide` are separate screens in a
   * slideshow, so both start a new page. Cells before the first slide marker
   * form an implicit first page.
   */
  function buildPages(includeNotes, includeSkip) {
    var pages = [];
    var current = null;
    Jupyter.notebook.get_cells().forEach(function (cell) {
      var type = slideTypeOf(cell);
      if (type === 'slide' || type === 'subslide') {
        current = { cells: [] };
        pages.push(current);
      }
      if (type === 'skip' && !includeSkip) {
        return;
      }
      if (type === 'notes' && !includeNotes) {
        return;
      }
      if (!current) {
        current = { cells: [] };
        pages.push(current);
      }
      current.cells.push({ cell: cell, type: type });
    });
    return pages.filter(function (page) {
      return page.cells.length > 0;
    });
  }

  /* ---- Cell cloning -------------------------------------------------------- */

  /** UI chrome that exists in the editing view but not in a slideshow. */
  var STRIP_SELECTORS = [
    '.celltoolbar',
    '.ctb_hideshow',
    '.cee-comment-widget',
    '.cee-split-gutter',
    '.CodeMirror-cursors',
    '.CodeMirror-scrollbar-filler',
    '.CodeMirror-gutter-filler'
  ].join(', ');

  function cloneCell(entry) {
    var node = entry.cell.element[0].cloneNode(true);
    node.classList.remove('selected', 'jupyter-soft-selected', 'unselected');
    node.classList.add('psr-cell');
    Array.prototype.slice
      .call(node.querySelectorAll(STRIP_SELECTORS))
      .forEach(function (el) {
        el.remove();
      });
    // Cloned nodes must not carry duplicate ids into the live document.
    Array.prototype.slice.call(node.querySelectorAll('[id]')).forEach(function (el) {
      el.removeAttribute('id');
    });
    node.removeAttribute('id');

    if (entry.type === 'notes') {
      var box = document.createElement('div');
      box.className = 'psr-notes';
      var label = document.createElement('div');
      label.className = 'psr-tag psr-notes-tag';
      label.textContent = 'Speaker notes';
      box.appendChild(label);
      box.appendChild(node);
      return box;
    }
    if (entry.type === 'skip') {
      var wrap = document.createElement('div');
      wrap.className = 'psr-skipped';
      var tag = document.createElement('div');
      tag.className = 'psr-tag psr-skip-tag';
      tag.textContent = 'Skipped in slideshow';
      wrap.appendChild(tag);
      wrap.appendChild(node);
      return wrap;
    }
    return node;
  }

  /* ---- Preview overlay ----------------------------------------------------- */

  var root = null;
  var pagesEl = null;
  var onKeydown = null;

  function close() {
    if (!root) {
      return;
    }
    document.removeEventListener('keydown', onKeydown, true);
    onKeydown = null;
    root.remove();
    root = null;
    pagesEl = null;
    document.body.classList.remove(ACTIVE_CLASS);
    Jupyter.keyboard_manager.enable();
  }

  function rebuild() {
    if (!pagesEl) {
      return;
    }
    pagesEl.textContent = '';
    var pages = buildPages(getFlag(NOTES_SETTING), getFlag(SKIP_SETTING));
    var total = pages.length;
    pages.forEach(function (page, index) {
      var slide = document.createElement('div');
      slide.className = 'psr-slide';
      page.cells.forEach(function (entry) {
        slide.appendChild(cloneCell(entry));
      });
      var num = document.createElement('div');
      num.className = 'psr-pagenum';
      num.textContent = index + 1 + ' / ' + total;
      slide.appendChild(num);
      pagesEl.appendChild(slide);
    });
    if (!total) {
      var empty = document.createElement('div');
      empty.className = 'psr-empty';
      empty.textContent = 'No slides to print — nothing is visible with the current toggles.';
      pagesEl.appendChild(empty);
    }
  }

  function makeToggle(labelText, key) {
    var label = document.createElement('label');
    label.className = 'psr-toggle';
    var box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = getFlag(key);
    box.addEventListener('change', function () {
      setFlag(key, box.checked);
      rebuild();
    });
    label.appendChild(box);
    label.appendChild(document.createTextNode(' ' + labelText));
    return label;
  }

  function makeButton(text, className, onClick) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'psr-btn ' + className;
    btn.textContent = text;
    btn.addEventListener('click', function (event) {
      event.preventDefault();
      onClick();
    });
    return btn;
  }

  function open() {
    if (root) {
      close();
    }
    root = document.createElement('div');
    root.id = ROOT_ID;

    var toolbar = document.createElement('div');
    toolbar.className = 'psr-toolbar';
    var title = document.createElement('span');
    title.className = 'psr-title';
    title.textContent = 'Print slides';
    var spacer = document.createElement('span');
    spacer.className = 'psr-spacer';
    toolbar.appendChild(title);
    toolbar.appendChild(makeToggle('Include speaker notes', NOTES_SETTING));
    toolbar.appendChild(makeToggle('Include skipped cells', SKIP_SETTING));
    toolbar.appendChild(spacer);
    toolbar.appendChild(
      makeButton('Print / Save as PDF', 'psr-btn-primary', function () {
        window.print();
      })
    );
    toolbar.appendChild(makeButton('Close', '', close));
    root.appendChild(toolbar);

    pagesEl = document.createElement('div');
    pagesEl.className = 'psr-pages';
    root.appendChild(pagesEl);

    document.body.appendChild(root);
    document.body.classList.add(ACTIVE_CLASS);
    // The notebook's shortcuts (and RISE's) must not fire behind the preview.
    Jupyter.keyboard_manager.disable();

    onKeydown = function (event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
      } else if (
        (event.ctrlKey || event.metaKey) &&
        (event.key === 'p' || event.key === 'P')
      ) {
        // Ctrl+P in the preview prints the slides, not the notebook page.
        event.preventDefault();
        event.stopPropagation();
        window.print();
      }
    };
    document.addEventListener('keydown', onKeydown, true);

    rebuild();
  }

  /* ---- Wiring -------------------------------------------------------------- */

  function loadCss() {
    var link = document.createElement('link');
    link.type = 'text/css';
    link.rel = 'stylesheet';
    link.href = require.toUrl('./main.css');
    document.head.appendChild(link);
  }

  function init() {
    loadCss();
    var action = Jupyter.actions.register(
      {
        icon: 'fa-print',
        help: 'Print slides — a slide-per-page PDF view of the slideshow',
        help_index: 'zz',
        handler: open
      },
      'print-slides',
      'print-slides-retro'
    );
    Jupyter.toolbar.add_buttons_group([action]);

    // File ▸ Print Slides…, right after the stock Print Preview item.
    var link = $('<a/>', { href: '#' }).text('Print Slides…');
    link.on('click', function (event) {
      event.preventDefault();
      open();
    });
    var item = $('<li/>', { id: 'psr_print_slides' }).append(link);
    var anchor = $('#print_preview');
    if (anchor.length) {
      anchor.after(item);
    } else {
      $('#file_menu').append(item);
    }
    console.log('[print_slides_retro] loaded');
  }

  function load_ipython_extension() {
    if (Jupyter.notebook && Jupyter.notebook._fully_loaded) {
      init();
    } else {
      events.on('notebook_loaded.Notebook', init);
    }
  }

  return { load_ipython_extension: load_ipython_extension };
});
