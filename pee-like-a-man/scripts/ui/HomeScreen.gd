extends Control
## Home: title, Play, input mode, sensitivity, invert, Sensor Debug.

var _mode_btn: Button
var _sens_btn: Button
var _inv_x: CheckButton
var _inv_y: CheckButton


func _ready() -> void:
	GameManager.reset()
	var m := UiKit.screen(self)
	var v := UiKit.vbox(28)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	m.add_child(v)

	v.add_child(UiKit.label("Pee Like a Man", 76))
	v.add_child(UiKit.label("Aim. Don't Panic.", 40, UiKit.JUNGLE))
	v.add_child(_demo_card())

	var play := UiKit.button("PLAY", UiKit.YELLOW, 64, 160)
	play.pressed.connect(_on_play)
	v.add_child(play)

	_mode_btn = UiKit.button("", UiKit.MINT, 36)
	_mode_btn.pressed.connect(AimController.toggle_mode)
	v.add_child(_mode_btn)

	_sens_btn = UiKit.button("", UiKit.WHITE, 32)
	_sens_btn.pressed.connect(_cycle_sensitivity)
	v.add_child(_sens_btn)

	var inv := UiKit.hbox(24)
	inv.alignment = BoxContainer.ALIGNMENT_CENTER
	_inv_x = _toggle("Invert X", "invert_x")
	_inv_y = _toggle("Invert Y", "invert_y")
	inv.add_child(_inv_x)
	inv.add_child(_inv_y)
	v.add_child(inv)

	var dbg := UiKit.button("Sensor Debug", UiKit.SKY.darkened(0.1), 32)
	dbg.pressed.connect(SceneRouter.goto.bind("sensor_debug"))
	v.add_child(dbg)

	v.add_child(UiKit.label("Stand steady in a safe, dry place. Phase 0 test build.", 26, UiKit.INK.lightened(0.3)))

	SaveService.settings_changed.connect(_refresh)
	_refresh()


func _demo_card() -> Control:
	var c := PanelContainer.new()
	c.add_theme_stylebox_override("panel", UiKit.box(UiKit.WHITE, 32, UiKit.INK, 4))
	c.add_child(UiKit.label("Hold the phone in front of you,\ntilt to aim, hold the button to pee.", 30))
	return c


func _toggle(text: String, key: String) -> CheckButton:
	var t := CheckButton.new()
	t.text = text
	t.add_theme_font_size_override("font_size", 32)
	t.add_theme_color_override("font_color", UiKit.INK)
	t.custom_minimum_size = Vector2(0, UiKit.MIN_TOUCH)
	t.toggled.connect(func(on: bool) -> void: SaveService.set_setting(key, on))
	return t


func _refresh() -> void:
	_mode_btn.text = "Input: %s  (tap to switch)" % AimController.mode_name()
	_sens_btn.text = "Motion sensitivity: %s" % ["Low", "Medium", "High"][AimController.sensitivity_index]
	_inv_x.set_pressed_no_signal(AimController.invert_x)
	_inv_y.set_pressed_no_signal(AimController.invert_y)


func _cycle_sensitivity() -> void:
	var n := AimController.config.sensitivity_levels.size()
	SaveService.set_setting("sensitivity_index", (AimController.sensitivity_index + 1) % n)


func _on_play() -> void:
	GameManager.transition(GameManager.State.CALIBRATING)
	SceneRouter.goto("calibration")
