class_name TouchInput
extends Node
## Touch / mouse / keyboard fallback. Same output contract as MotionInput: aim in -1..1.

var config: InputConfig
var aim := Vector2.ZERO


## Drag delta in pixels; ref_width is the width of the drag area (resolution independent).
## Screen y grows downward, aim.y grows "farther", so dragging up aims farther.
func feed_drag(relative: Vector2, ref_width: float) -> void:
	if ref_width <= 0.0:
		return
	var d := relative / ref_width * config.touch_gain
	aim = Vector2(clampf(aim.x + d.x, -1.0, 1.0), clampf(aim.y - d.y, -1.0, 1.0))


func recenter() -> void:
	aim = Vector2.ZERO


func _process(delta: float) -> void:
	var dir := Input.get_vector("ui_left", "ui_right", "ui_down", "ui_up")
	if dir != Vector2.ZERO:
		aim = (aim + dir * config.keyboard_speed * delta).clamp(-Vector2.ONE, Vector2.ONE)
