class_name SensorDebugPanel
extends PanelContainer
## Live sensor readout (spec §6.4): gyro / gravity / accel XYZ, health, angles, aim.

const HEALTH_NAMES := ["WAITING", "OK", "ACCEL FALLBACK", "UNAVAILABLE"]

var _text: Label
var _pad: Control


func _ready() -> void:
	add_theme_stylebox_override("panel", UiKit.box(Color(0.08, 0.12, 0.15, 0.82), 20))
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var v := UiKit.vbox(8)
	add_child(v)
	_text = UiKit.label("", 22, UiKit.WHITE, HORIZONTAL_ALIGNMENT_LEFT)
	var mono := SystemFont.new()
	mono.font_names = PackedStringArray(["monospace"])
	_text.add_theme_font_override("font", mono)
	v.add_child(_text)
	_pad = Control.new()
	_pad.custom_minimum_size = Vector2(200, 200)
	_pad.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_pad.draw.connect(_draw_pad)
	v.add_child(_pad)


static func v3(v: Vector3) -> String:
	return "%+6.2f %+6.2f %+6.2f |%5.2f|" % [v.x, v.y, v.z, v.length()]


func _process(_delta: float) -> void:
	var m := AimController.motion
	var d := MotionMath.angle_delta(m.angles, m.reference)
	_text.text = "\n".join([
		"Mode: %s   Health: %s" % [AimController.mode_name(), HEALTH_NAMES[m.health]],
		"gravity  " + v3(m.raw_gravity),
		"accel    " + v3(m.raw_accel),
		"gyro     " + v3(m.raw_gyro) + " rad/s",
		"tilt  roll %+6.1f°  pitch %+6.1f°" % [rad_to_deg(m.angles.x), rad_to_deg(m.angles.y)],
		"delta roll %+6.1f°  pitch %+6.1f°  yaw %+5.1f°" % [rad_to_deg(d.x), rad_to_deg(d.y), m.yaw_deg],
		"motion aim %+5.2f %+5.2f   touch aim %+5.2f %+5.2f" % [m.aim.x, m.aim.y, AimController.touch.aim.x, AimController.touch.aim.y],
		"FINAL aim  %+5.2f %+5.2f   sens x%.1f" % [AimController.aim.x, AimController.aim.y, AimController.sensitivity()],
		"calibrated: %s   FPS %d" % ["yes" if m.has_reference else "no", Engine.get_frames_per_second()],
		"device: %s / %s" % [OS.get_name(), OS.get_model_name()],
	])
	_pad.queue_redraw()


func _draw_pad() -> void:
	var s := _pad.size
	_pad.draw_rect(Rect2(Vector2.ZERO, s), Color(1, 1, 1, 0.1))
	_pad.draw_rect(Rect2(Vector2.ZERO, s), Color(1, 1, 1, 0.5), false, 2.0)
	_pad.draw_line(Vector2(s.x / 2, 0), Vector2(s.x / 2, s.y), Color(1, 1, 1, 0.3))
	_pad.draw_line(Vector2(0, s.y / 2), Vector2(s.x, s.y / 2), Color(1, 1, 1, 0.3))
	var a := AimController.aim
	_pad.draw_circle(Vector2((a.x + 1) * 0.5 * s.x, (1 - a.y) * 0.5 * s.y), 10, UiKit.YELLOW)
