# PlantUML: Preview
#
# Renders the current file once, as a PNG, and opens it in Zed's image viewer.

locate_preview png
require_tools
render_preview || exit 1
open_in_zed "$preview_file"
