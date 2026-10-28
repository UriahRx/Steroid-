extends Node
## Owns the input sources, applies mode, sensitivity and invert, and exposes the final
## aim (-1..1). Converts aim to a landing point for previews. Never touches scoring.

signal aim_changed(aim: Vector2)
signal mode_changed(mode: int)

enum Mode { MOTION, TOUCH }

const CONFIG_PATH := "res://resources/balancing/input_config.tres"

var config: InputConfig
var motion: MotionInput
var touch: TouchInput
var mode: int = Mode.TOUCH
var sensitivity_index := 1
var invert_x := false
var invert_y := false
var aim := Vector2.ZERO


func _ready() -> void:
	config = load(CONFIG_PATH) as InputConfig
	if config == null:
		push_warning("AimController: missing %s, using defaults" % CONFIG_PATH)
		config = InputConfig.new()
	motion = MotionInput.new()
	motion.name = "MotionInput"
	motion.config = config
	add_child(motion)
	touch = TouchInput.new()
	touch.name = "TouchInput"
	touch.config = config
	add_child(touch)
	apply_settings()
	SaveService.settings_changed.connect(apply_settings)


func apply_settings() -> void:
	var m: int = Mode.MOTION if SaveService.get_setting("input_mode") == "motion" else Mode.TOUCH
	sensitivity_index = clampi(SaveService.get_setting("sensitivity_index"), 0, config.sensitivity_levels.size() - 1)
	invert_x = SaveService.get_setting("invert_x")
	invert_y = SaveService.get_setting("invert_y")
	if m != mode:
		mode = m
		mode_changed.emit(mode)


func set_mode(m: int) -> void:
	SaveService.set_setting("input_mode", "motion" if m == Mode.MOTION else "touch")


func toggle_mode() -> void:
	set_mode(Mode.TOUCH if mode == Mode.MOTION else Mode.MOTION)


func mode_name() -> String:
	return "Motion" if mode == Mode.MOTION else "Touch"


func sensitivity() -> float:
	return config.sensitivity_levels[sensitivity_index]


func recenter() -> void:
	if mode == Mode.MOTION:
		motion.recenter()
	else:
		touch.recenter()


static func shape_aim(raw: Vector2, sens: float, inv_x: bool, inv_y: bool) -> Vector2:
	var a := raw * sens
	if inv_x:
		a.x = -a.x
	if inv_y:
		a.y = -a.y
	return a.clamp(-Vector2.ONE, Vector2.ONE)


func _physics_process(_delta: float) -> void:
	var raw := motion.aim if mode == Mode.MOTION else touch.aim
	# Touch already maps finger travel 1:1; sensitivity only scales motion.
	var sens := sensitivity() if mode == Mode.MOTION else 1.0
	var new_aim := shape_aim(raw, sens, invert_x, invert_y)
	if not new_aim.is_equal_approx(aim):
		aim = new_aim
		aim_changed.emit(aim)


## Landing point on a horizontal plane at height y, in front of a player at the origin
## looking down -Z. aim.x → lateral, aim.y → depth (near..far).
static func landing_point(a: Vector2, lateral_range: float, near: float, far: float, y: float) -> Vector3:
	var depth := lerpf(near, far, (a.y + 1.0) * 0.5)
	return Vector3(a.x * lateral_range, y, -depth)
