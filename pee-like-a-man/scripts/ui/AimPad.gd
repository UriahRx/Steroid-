class_name AimPad
extends Control
## Transparent drag surface feeding TouchInput. Only drags that START inside this rect
## and are not owned by the HoldButton move the aim.

var hold_button: HoldButton
var _drag_indices := {}
var _mouse_drag := false


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _input(event: InputEvent) -> void:
	if not is_visible_in_tree() or get_tree().paused:
		return
	if event is InputEventScreenTouch:
		if event.pressed and get_global_rect().has_point(event.position) \
				and not (hold_button and hold_button.owns_touch(event.index)):
			_drag_indices[event.index] = true
		elif not event.pressed:
			_drag_indices.erase(event.index)
	elif event is InputEventScreenDrag:
		if _drag_indices.has(event.index):
			AimController.touch.feed_drag(event.relative, size.x)
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.device == InputEvent.DEVICE_ID_EMULATION:
			return
		_mouse_drag = event.pressed and get_global_rect().has_point(event.position)
	elif event is InputEventMouseMotion and _mouse_drag:
		if event.device == InputEvent.DEVICE_ID_EMULATION:
			return
		AimController.touch.feed_drag(event.relative, size.x)


func release() -> void:
	_drag_indices.clear()
	_mouse_drag = false
