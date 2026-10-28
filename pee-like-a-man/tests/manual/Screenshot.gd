extends Node
## Dev tool: renders each screen and saves PNGs to user://shots (needs a display, not headless).
## godot --path . --rendering-method gl_compatibility res://tests/manual/Screenshot.tscn

func _ready() -> void:
	SaveService.path = "user://shot_save.json"
	SaveService.data = SaveService.defaults()
	DirAccess.make_dir_recursive_absolute("user://shots")
	await get_tree().process_frame
	for key in ["home", "calibration", "test_range", "sensor_debug"]:
		var inst: Node = load(SceneRouter.SCENES[key]).instantiate()
		get_tree().root.add_child(inst)
		if key == "test_range":
			AimController.touch.aim = Vector2(0.15, 0.1)
			if inst.debug_panel:
				inst.debug_panel.visible = false
		for i in 240:
			await get_tree().process_frame
		var img := get_viewport().get_texture().get_image()
		img.save_png("user://shots/%s.png" % key)
		print("saved ", ProjectSettings.globalize_path("user://shots/%s.png" % key))
		inst.queue_free()
		await get_tree().process_frame
	get_tree().quit()
