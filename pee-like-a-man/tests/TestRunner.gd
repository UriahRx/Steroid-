extends Node
## Headless test entry: unit tests, then smoke-loads every scene with autoloads active.
## Run:  godot --headless --path . res://tests/TestRunner.tscn
## Exit code = number of failures.

const UNIT_DIR := "res://tests/unit"
const SMOKE_FRAMES := 30


func _ready() -> void:
	# Never touch the developer's real settings.
	SaveService.path = "user://test_runner_save.json"
	SaveService.data = SaveService.defaults()
	var failures: Array[String] = []
	var count := 0
	for file in DirAccess.get_files_at(UNIT_DIR):
		if not (file.begins_with("test_") and file.ends_with(".gd")):
			continue
		var script: GDScript = load(UNIT_DIR.path_join(file))
		for method in script.get_script_method_list():
			if not String(method.name).begins_with("test_"):
				continue
			var tc: TestCase = script.new()
			tc._current = "%s::%s" % [file, method.name]
			tc.call(method.name)
			count += 1
			failures.append_array(tc.failures)
			print(("FAIL " if tc.failures.size() > 0 else "ok   ") + tc._current)
	print("Unit: %d tests, %d failures" % [count, failures.size()])

	failures.append_array(await _smoke())
	for f in failures:
		printerr("FAILURE: " + f)
	print("RESULT: %s (%d failures)" % ["PASS" if failures.is_empty() else "FAIL", failures.size()])
	get_tree().quit(failures.size())


func _frames(n: int) -> void:
	for i in n:
		await get_tree().process_frame


func _smoke() -> Array[String]:
	var out: Array[String] = []
	await _frames(1)  # root is busy during _ready
	for key in SceneRouter.SCENES.keys():
		var packed: PackedScene = load(SceneRouter.SCENES[key])
		if packed == null:
			out.append("smoke: cannot load %s" % key)
			continue
		var inst := packed.instantiate()
		get_tree().root.add_child(inst)
		await _frames(SMOKE_FRAMES)
		if not is_instance_valid(inst) or not inst.is_inside_tree():
			out.append("smoke: %s not in tree" % key)
		print("ok   smoke::%s" % key)
		inst.queue_free()
		await _frames(2)

	# End-to-end: Motion calibration through the autoload with injected gravity.
	AimController.set_mode(AimController.Mode.MOTION)
	await _frames(2)
	var m := AimController.motion
	m.inject(Vector3(0, -9.81, 0))
	m.begin_calibration()
	await get_tree().create_timer(1.3).timeout
	if not m.has_reference or m.is_calibrating():
		out.append("e2e: calibration did not complete")
	var t := deg_to_rad(AimController.config.max_tilt_x_deg)
	m.inject(Vector3(9.81 * sin(t), -9.81 * cos(t), 0))
	await get_tree().create_timer(1.0).timeout
	if absf(AimController.aim.x) < 0.5:
		out.append("e2e: tilt did not move final aim (%s)" % AimController.aim)
	print("ok   e2e::motion_calibration_and_tilt aim=%s" % AimController.aim)

	# Pause stops the tree; resume restores it.
	GameManager.reset()
	GameManager.transition(GameManager.State.CALIBRATING)
	GameManager.transition(GameManager.State.COUNTDOWN)
	GameManager.transition(GameManager.State.PLAYING)
	GameManager.pause()
	if not get_tree().paused:
		out.append("e2e: pause did not pause tree")
	GameManager.resume()
	if get_tree().paused:
		out.append("e2e: resume did not unpause")
	GameManager.reset()
	m.use_injected = false
	return out
