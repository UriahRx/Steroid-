extends Node
## Round state machine: READY → CALIBRATING → COUNTDOWN → PLAYING ⇄ PAUSED → RESULTS.

signal state_changed(from: int, to: int)

enum State { READY, CALIBRATING, COUNTDOWN, PLAYING, PAUSED, RESULTS }

const TRANSITIONS := {
	State.READY: [State.CALIBRATING],
	State.CALIBRATING: [State.COUNTDOWN, State.READY],
	State.COUNTDOWN: [State.PLAYING, State.PAUSED, State.CALIBRATING, State.READY],
	State.PLAYING: [State.PAUSED, State.RESULTS, State.CALIBRATING, State.READY],
	State.PAUSED: [State.PLAYING, State.COUNTDOWN, State.CALIBRATING, State.READY],
	State.RESULTS: [State.READY, State.CALIBRATING],
}

var state: int = State.READY
## State to return to on resume.
var resume_state: int = State.PLAYING


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS


static func is_valid_transition(from: int, to: int) -> bool:
	return TRANSITIONS.get(from, []).has(to)


static func state_name(s: int) -> String:
	return State.keys()[s]


func transition(to: int) -> bool:
	if not is_valid_transition(state, to):
		push_warning("GameManager: invalid transition %s → %s" % [state_name(state), state_name(to)])
		return false
	var from := state
	if to == State.PAUSED:
		resume_state = from
	state = to
	if is_inside_tree():
		get_tree().paused = (to == State.PAUSED)
	state_changed.emit(from, to)
	return true


func pause() -> bool:
	if state == State.PLAYING or state == State.COUNTDOWN:
		return transition(State.PAUSED)
	return false


func resume() -> bool:
	if state != State.PAUSED:
		return false
	return transition(resume_state)


## Force back to READY (e.g. going Home) from any state.
func reset() -> void:
	var from := state
	state = State.READY
	if is_inside_tree():
		get_tree().paused = false
	if from != State.READY:
		state_changed.emit(from, State.READY)


func _notification(what: int) -> void:
	# Backgrounding / phone call / losing focus must never leave the stream running.
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		pause()
