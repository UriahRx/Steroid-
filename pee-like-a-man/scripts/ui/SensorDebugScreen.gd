extends Control
## Standalone SensorDebug screen for on-device verification of raw sensor values.

var _pad: AimPad


func _ready() -> void:
	var m := UiKit.screen(self, UiKit.INK)
	var v := UiKit.vbox(20)
	m.add_child(v)
	v.add_child(UiKit.label("Sensor Debug", 56, UiKit.WHITE))
	var panel := SensorDebugPanel.new()
	v.add_child(panel)
	_pad = AimPad.new()
	_pad.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(_pad)
	v.add_child(UiKit.label("Touch mode: drag in the empty area to move the aim.", 26, UiKit.SKY))
	var row := UiKit.hbox(16)
	for spec in [["Recenter", AimController.recenter], ["Calibrate 1s", AimController.motion.begin_calibration],
			["Mode", AimController.toggle_mode], ["Back", SceneRouter.goto.bind("home")]]:
		var b := UiKit.button(spec[0], UiKit.MINT, 28)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.pressed.connect(spec[1])
		row.add_child(b)
	v.add_child(row)
