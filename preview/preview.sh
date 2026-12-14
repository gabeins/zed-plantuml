# PlantUML: Preview
#
# Renders the current file once, and opens it in Zed: a PNG in the image
# viewer, an SVG as code, whose preview is shown by the eye icon.

locate_preview "$preview_format"
require_tools
render_preview || exit 1
open_in_zed "$preview_file"
