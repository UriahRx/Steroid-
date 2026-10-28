class_name HoldButton
extends Control
## Big "HOLD TO PEE" button. Tracks its own touch index so another finger can drag
## the aim pad at the same time (multitouch). Also mouse (desktop) and Space key.

signal hold_started
signal hold_ended

var text := "HOLD TO PEE"
var holding := false
var _touch_index := -1
var _mouse_down := false
var _key_down := false


func _ready() -> void:
	custom_minimum_size = Vector2(0, 180)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _input(event: InputEvent) -> void:
	if not is_visible_in_tree() or get_tree().paused:
		return
	if event is InputEventScreenTouch:
		if event.pressed and _touch_index == -1 and get_global_rect().has_point(event.position):
			_touch_index = event.index
			get_viewport().set_input_as_handled()
		elif not event.pressed and event.index == _touch_index:
			_touch_index = -1
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		# Touch is already handled above; skip the emulated duplicate.
		if event.device == InputEvent.DEVICE_ID_EMULATION:
			return
		if event.pressed and get_global_rect().has_point(event.position):
			_mouse_down = true
		elif not event.pressed:
			_mouse_down = false
	elif event is InputEventKey and event.keycode == KEY_SPACE and not event.echo:
		_key_down = event.pressed
	_update()


## Drop every hold source (pause, focus loss) so the stream can never stick on.
func release() -> void:
	_touch_index = -1
	_mouse_down = false
	_key_down = false
	_update()


func owns_touch(index: int) -> bool:
	return index == _touch_index


func _update() -> void:
	var now := _touch_index != -1 or _mouse_down or _key_down
	if now == holding:
		return
	holding = now
	queue_redraw()
	if holding:
		hold_started.emit()
	else:
		hold_ended.emit()


func _draw() -> void:
	var r := Rect2(Vector2.ZERO, size)
	var bg := UiKit.YELLOW.darkened(0.25) if holding else UiKit.YELLOW
	draw_style_box(UiKit.box(bg, 48, UiKit.INK, 6), r)
	var font := get_theme_default_font()
	var fs := 56
	var ts := font.get_string_size(text, HORIZONTAL_ALIGNMENT_CENTER, -1, fs)
	draw_string(font, Vector2((size.x - ts.x) * 0.5, (size.y + ts.y * 0.6) * 0.5), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, UiKit.INK)
