extends Control
## Calibration (spec §6.4.3): hold the comfortable pose, tap CALIBRATE, keep still 1 s.
## Re-entered before every round; also reachable from Pause.

var _status: Label
var _progress: ProgressBar
var _calibrate: Button
var _start: Button
var _switch: Button
var _done := false


func _ready() -> void:
	if GameManager.state != GameManager.State.CALIBRATING:
		GameManager.transition(GameManager.State.CALIBRATING)
	var m := UiKit.screen(self)
	var v := UiKit.vbox(28)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	m.add_child(v)

	v.add_child(UiKit.label("Calibrate", 72))
	v.add_child(UiKit.label("Hold the phone in front of your waist — or your chest (Comfort) — screen facing you. Keep still and tap CALIBRATE.", 32))
	_status = UiKit.label("", 34, UiKit.JUNGLE)
	v.add_child(_status)
	_progress = ProgressBar.new()
	_progress.custom_minimum_size = Vector2(0, 40)
	_progress.max_value = 1.0
	_progress.show_percentage = false
	v.add_child(_progress)

	_calibrate = UiKit.button("CALIBRATE", UiKit.MINT, 56, 160)
	_calibrate.pressed.connect(_on_calibrate)
	v.add_child(_calibrate)
	_switch = UiKit.button("", UiKit.WHITE, 32)
	_switch.pressed.connect(AimController.toggle_mode)
	v.add_child(_switch)
	_start = UiKit.button("START", UiKit.YELLOW, 56, 140)
	_start.disabled = true
	_start.pressed.connect(_on_start)
	v.add_child(_start)
	var back := UiKit.button("Home", UiKit.SKY.darkened(0.1), 32)
	back.pressed.connect(SceneRouter.goto.bind("home"))
	v.add_child(back)

	AimController.motion.calibration_finished.connect(_on_calibrated)
	AimController.mode_changed.connect(_on_mode_changed)


func _process(_delta: float) -> void:
	var motion := AimController.mode == AimController.Mode.MOTION
	var m := AimController.motion
	_switch.text = "Input: %s  (tap to switch)" % AimController.mode_name()
	_progress.value = m.calibration_progress() if not _done else 1.0
	_calibrate.disabled = m.is_calibrating()
	_start.disabled = not _done
	if not motion:
		_status.text = "Touch mode: drag to aim. CALIBRATE just recenters." if not _done else "Ready"
	elif m.is_calibrating():
		_status.text = "Hold still…"
	elif m.health == MotionInput.Health.UNAVAILABLE:
		_status.text = "Motion input unavailable — switch to Touch."
	elif m.health == MotionInput.Health.WAITING:
		_status.text = "Waiting for motion sensor…"
	elif _done:
		_status.text = "Calibrated — this pose is now centre."
	else:
		_status.text = "Sensor OK%s. Get into position." % (" (accelerometer)" if m.health == MotionInput.Health.ACCEL_FALLBACK else "")


func _on_calibrate() -> void:
	if AimController.mode == AimController.Mode.MOTION:
		_done = false
		AimController.motion.begin_calibration()
	else:
		AimController.touch.recenter()
		_done = true


func _on_mode_changed(_m: int) -> void:
	_done = false


func _on_calibrated(success: bool) -> void:
	_done = success


func _on_start() -> void:
	GameManager.transition(GameManager.State.COUNTDOWN)
	SceneRouter.goto("test_range")
