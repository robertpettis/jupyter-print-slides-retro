# jupyter-print-slides-retro

> **⚠️ This is a purpose-built, personal tool for one specific environment.**
>
> It exists to print RISE slideshows from a **legacy classic Jupyter
> Notebook 6.x environment** (`notebook 6.5.x` + `RISE 5.7`, the "rise6"
> conda environment) and is maintained on a best-effort basis for that
> environment only. It will not load in JupyterLab or Notebook 7.
>
> If you just want PDFs of notebook slides in a modern setup, use
> `jupyter nbconvert --to slides` plus a reveal.js PDF workflow (or
> [decktape](https://github.com/astefanutti/decktape)) instead.

## What it does

Adds a **print button** (and *File ▸ Print Slides…*) to the classic notebook
that produces a printable, slide-per-page view of the notebook **as a
slideshow**:

- Cells are grouped into pages using the same slideshow metadata RISE uses:
  `slide` and `subslide` start a new page; `fragment` and untagged cells join
  the current page (fragments fully revealed, as at the end of a slide).
- The live, rendered notebook DOM is cloned, so plots, images, MathJax and
  syntax highlighting appear exactly as on screen.
- A preview opens first, with toggles to **include speaker notes** (shown in
  a labelled notes box on their slide's page) and **include skipped cells**
  (shown with a "skipped" tag). Both are off by default, matching what the
  audience sees; both preferences persist in `localStorage`.
- **Print / Save as PDF** opens the browser print dialog scoped to the slide
  pages — landscape, one slide per page. Choose "Save as PDF" as the printer
  to get the file.

## Install

Straight from git — no PyPI release, on purpose:

```bash
conda activate rise6
pip install git+https://github.com/robertpettis/jupyter-print-slides-retro.git
```

Then restart `jupyter notebook`. The nbextension registers and enables itself
at install time; there is no separate `jupyter nbextension install/enable`
step.

To uninstall:

```bash
pip uninstall jupyter-print-slides-retro
```

## Requirements

- `notebook >= 6, < 7` (classic Notebook)
- A reasonably modern browser; tested with Chrome/Edge. RISE itself is not
  required at print time — only the slideshow cell metadata is read.

## Usage notes

- Run the notebook first: the print view clones what is currently rendered,
  so un-executed cells print without their outputs.
- In the preview, `Esc` (or the Close button) returns to the notebook.
- Content that genuinely doesn't fit one printed page flows onto the next
  page rather than being clipped mid-line.

## License

BSD-3-Clause.
