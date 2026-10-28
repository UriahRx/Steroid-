extends Node
## Local, versioned save file (settings + future high scores). No network, no account.

signal settings_changed

const SAVE_VERSION := 1
const DEFAULT_PATH := "user://save.json"

var path: String = DEFAULT_PATH
var data: Dictionary = {}


func _ready() -> void:
	load_data()


static func defaults() -> Dictionary:
	return {
		"version": SAVE_VERSION,
		"settings": {
			"input_mode": "motion" if OS.has_feature("mobile") else "touch",
			"sensitivity_index": 1,
			"invert_x": false,
			"invert_y": false,
			"left_handed": false,
			"show_debug": false,
		},
		"highscores": {},
	}


## Merge a loaded dictionary onto defaults so new keys appear and bad types are dropped.
static func sanitize(loaded: Variant) -> Dictionary:
	var out := defaults()
	if typeof(loaded) != TYPE_DICTIONARY:
		return out
	var loaded_settings: Variant = loaded.get("settings", {})
	if typeof(loaded_settings) == TYPE_DICTIONARY:
		for key in out.settings.keys():
			if loaded_settings.has(key) and typeof(loaded_settings[key]) == typeof(out.settings[key]):
				out.settings[key] = loaded_settings[key]
			elif loaded_settings.has(key) and typeof(out.settings[key]) == TYPE_INT and typeof(loaded_settings[key]) == TYPE_FLOAT:
				# JSON numbers come back as float.
				out.settings[key] = int(loaded_settings[key])
	var hs: Variant = loaded.get("highscores", {})
	if typeof(hs) == TYPE_DICTIONARY:
		out.highscores = hs
	return out


func load_data() -> void:
	if not FileAccess.file_exists(path):
		data = defaults()
		return
	var text := FileAccess.get_file_as_string(path)
	var json := JSON.new()
	if json.parse(text) != OK:
		push_warning("SaveService: corrupt save at %s, backing up and resetting." % path)
		DirAccess.copy_absolute(ProjectSettings.globalize_path(path), ProjectSettings.globalize_path(path + ".corrupt"))
		data = defaults()
		return
	data = sanitize(json.data)


func save_data() -> bool:
	var tmp := path + ".tmp"
	var f := FileAccess.open(tmp, FileAccess.WRITE)
	if f == null:
		push_warning("SaveService: cannot write %s (%s)" % [tmp, error_string(FileAccess.get_open_error())])
		return false
	f.store_string(JSON.stringify(data, "\t"))
	f.close()
	var err := DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp), ProjectSettings.globalize_path(path))
	if err != OK:
		push_warning("SaveService: rename failed (%s)" % error_string(err))
		return false
	return true


func get_setting(key: String) -> Variant:
	return data.settings.get(key)


func set_setting(key: String, value: Variant) -> void:
	if data.settings.get(key) == value:
		return
	data.settings[key] = value
	save_data()
	settings_changed.emit()
