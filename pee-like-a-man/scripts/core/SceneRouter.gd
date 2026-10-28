extends Node
## Central scene navigation so screens never hard-code each other's paths.

const SCENES := {
	"home": "res://scenes/menus/Home.tscn",
	"calibration": "res://scenes/ui/Calibration.tscn",
	"test_range": "res://scenes/game/TestRange.tscn",
	"sensor_debug": "res://scenes/ui/SensorDebug.tscn",
}


func goto(key: String) -> void:
	if not SCENES.has(key):
		push_error("SceneRouter: unknown scene '%s'" % key)
		return
	get_tree().paused = false
	get_tree().change_scene_to_file.call_deferred(SCENES[key])
