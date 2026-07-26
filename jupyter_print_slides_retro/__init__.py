"""Print RISE slideshows to PDF from classic Notebook 6."""

__version__ = "0.2.0"


def _jupyter_nbextension_paths():
    """Fallback for `jupyter nbextension install --py` workflows."""
    return [
        {
            "section": "notebook",
            "src": "nbextension",
            "dest": "print_slides_retro",
            "require": "print_slides_retro/main",
        }
    ]
