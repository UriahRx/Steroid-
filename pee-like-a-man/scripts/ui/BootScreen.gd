extends Control
## Entry point. Autoloads (SaveService etc.) are already loaded; go to Home.


func _ready() -> void:
	UiKit.screen(self).add_child(UiKit.label("Pee Like a Man", 64))
	GameManager.reset()
	SceneRouter.goto("home")
