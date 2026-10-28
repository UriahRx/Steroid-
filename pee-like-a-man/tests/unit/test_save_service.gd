extends TestCase

const S := preload("res://scripts/core/SaveService.gd")
const PATH := "user://test_save.json"


func _cleanup() -> void:
	for p in [PATH, PATH + ".tmp", PATH + ".corrupt"]:
		if FileAccess.file_exists(p):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(p))


func test_round_trip() -> void:
	_cleanup()
	var a: Node = S.new()
	a.path = PATH
	a.load_data()
	a.data.settings.sensitivity_index = 2
	a.data.settings.invert_x = true
	check(a.save_data(), "saved")
	var b: Node = S.new()
	b.path = PATH
	b.load_data()
	check(b.get_setting("sensitivity_index") == 2, "int survives JSON")
	check(typeof(b.get_setting("sensitivity_index")) == TYPE_INT, "int type restored")
	check(b.get_setting("invert_x") == true, "bool")
	a.free()
	b.free()
	_cleanup()


func test_corrupt_file_resets_to_defaults() -> void:
	_cleanup()
	var f := FileAccess.open(PATH, FileAccess.WRITE)
	f.store_string("{not json")
	f.close()
	var s: Node = S.new()
	s.path = PATH
	s.load_data()
	check(s.data.version == S.SAVE_VERSION, "defaults")
	check(FileAccess.file_exists(PATH + ".corrupt"), "backup kept")
	s.free()
	_cleanup()


func test_sanitize_drops_wrong_types_and_adds_new_keys() -> void:
	var out: Dictionary = S.sanitize({"settings": {"invert_x": "yes", "left_handed": true}})
	check(out.settings.invert_x == false, "wrong type ignored")
	check(out.settings.left_handed == true, "valid kept")
	check(out.settings.has("show_debug"), "missing key filled")
	check(S.sanitize([1, 2]).version == S.SAVE_VERSION, "non-dict")
