class_name UiKit
extends RefCounted
## Shared palette and widget factory (spec §5). Large type, rounded, high contrast.

const SKY := Color("#D8F1F7")
const MINT := Color("#79CBB7")
const YELLOW := Color("#F8C654")
const INK := Color("#24333B")
const JUNGLE := Color("#3F8B57")
const DANGER := Color("#E5604D")
const WHITE := Color.WHITE

## 44dp minimum touch target at the 720px-wide base viewport ≈ 88px; we go larger.
const MIN_TOUCH := 96


static func box(bg: Color, radius: int = 24, border: Color = Color.TRANSPARENT, border_w: int = 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.set_corner_radius_all(radius)
	s.set_content_margin_all(16)
	if border_w > 0:
		s.border_color = border
		s.set_border_width_all(border_w)
	return s


static func label(text: String, size: int = 36, color: Color = INK, align: int = HORIZONTAL_ALIGNMENT_CENTER) -> Label:
	var l := Label.new()
	l.text = text
	l.horizontal_alignment = align
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	return l


static func button(text: String, bg: Color = MINT, size: int = 40, min_h: int = MIN_TOUCH) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(MIN_TOUCH, min_h)
	b.add_theme_font_size_override("font_size", size)
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		b.add_theme_color_override(c, INK)
	b.add_theme_stylebox_override("normal", box(bg, 28, INK, 4))
	b.add_theme_stylebox_override("hover", box(bg.lightened(0.15), 28, INK, 4))
	b.add_theme_stylebox_override("pressed", box(bg.darkened(0.2), 28, INK, 4))
	b.add_theme_stylebox_override("focus", box(Color.TRANSPARENT, 28, INK, 2))
	b.add_theme_stylebox_override("disabled", box(bg.lerp(Color.GRAY, 0.6), 28, INK.lightened(0.4), 4))
	return b


static func vbox(sep: int = 24) -> VBoxContainer:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", sep)
	return v


static func hbox(sep: int = 16) -> HBoxContainer:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", sep)
	return h


## Full-rect background + safe-area margin container. Returns the margin container.
static func screen(root: Control, bg: Color = SKY) -> MarginContainer:
	var rect := ColorRect.new()
	rect.color = bg
	rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(rect)
	var m := MarginContainer.new()
	m.set_anchors_preset(Control.PRESET_FULL_RECT)
	apply_safe_area(root, m, 32)
	root.add_child(m)
	return m


## Pads a MarginContainer by the device safe area (notch / gesture bar) plus a gutter.
static func apply_safe_area(root: Control, m: MarginContainer, gutter: int) -> void:
	var insets := safe_insets(root)
	m.add_theme_constant_override("margin_left", gutter + int(insets.position.x))
	m.add_theme_constant_override("margin_top", gutter + int(insets.position.y))
	m.add_theme_constant_override("margin_right", gutter + int(insets.size.x))
	m.add_theme_constant_override("margin_bottom", gutter + int(insets.size.y))


## Returns Rect2(left, top, right, bottom) insets in viewport (canvas) pixels.
static func safe_insets(root: Control) -> Rect2:
	if DisplayServer.get_name() == "headless":
		return Rect2()
	var screen_size := Vector2(DisplayServer.screen_get_size())
	var safe := Rect2(DisplayServer.get_display_safe_area())
	if screen_size.x <= 0 or safe.size.x <= 0:
		return Rect2()
	var vp := root.get_viewport_rect().size
	var k := vp / screen_size
	return Rect2(safe.position.x * k.x, safe.position.y * k.y,
		(screen_size.x - safe.end.x) * k.x, (screen_size.y - safe.end.y) * k.y)
