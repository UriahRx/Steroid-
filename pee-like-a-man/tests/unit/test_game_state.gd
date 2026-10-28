extends TestCase

const S := preload("res://scripts/core/GameManager.gd")


func test_happy_path() -> void:
	var gm: Node = S.new()
	for to in [S.State.CALIBRATING, S.State.COUNTDOWN, S.State.PLAYING, S.State.PAUSED, S.State.PLAYING, S.State.RESULTS, S.State.READY]:
		check(gm.transition(to), "→ %s" % S.state_name(to))
	gm.free()


func test_invalid_transitions_rejected() -> void:
	check(not S.is_valid_transition(S.State.READY, S.State.PLAYING), "cannot skip calibration")
	check(not S.is_valid_transition(S.State.RESULTS, S.State.PAUSED), "no pause on results")
	check(not S.is_valid_transition(S.State.READY, S.State.PAUSED), "no pause on ready")


func test_pause_resume_returns_to_previous_state() -> void:
	var gm: Node = S.new()
	gm.transition(S.State.CALIBRATING)
	gm.transition(S.State.COUNTDOWN)
	check(gm.pause(), "pause in countdown")
	check(gm.resume(), "resume")
	check(gm.state == S.State.COUNTDOWN, "back to countdown")
	gm.transition(S.State.PLAYING)
	gm.pause()
	check(not gm.pause(), "double pause no-op")
	gm.resume()
	check(gm.state == S.State.PLAYING, "back to playing")
	gm.free()


func test_focus_loss_pauses() -> void:
	var gm: Node = S.new()
	gm.transition(S.State.CALIBRATING)
	gm.transition(S.State.COUNTDOWN)
	gm.transition(S.State.PLAYING)
	gm._notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
	check(gm.state == S.State.PAUSED, "auto pause")
	gm.free()
