// Shared Input Hub for Desktop Keyboard/Mouse and Android Touch Controls

class InputHub {
  public keysHeld = new Set<string>();
  public keysJustPressed = new Set<string>();

  // Mobile virtual joystick vector (-1 to +1)
  public joyX = 0;
  public joyY = 0;

  // Mobile action buttons
  public touchSprint = false;
  public touchThrottle = false;
  public touchBrake = false;
  public touchSteer = 0; // -1 left, 0 neutral, +1 right

  // Camera orbit rotation & zoom deltas
  public cameraYawDelta = 0;
  public cameraPitchDelta = 0;
  public cameraZoomDelta = 0;

  public consumeJustPressed(code: string): boolean {
    if (this.keysJustPressed.has(code)) {
      this.keysJustPressed.delete(code);
      return true;
    }
    return false;
  }

  public triggerVirtualKey(code: string) {
    this.keysJustPressed.add(code);
  }

  public clearAll() {
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.touchSprint = false;
    this.touchThrottle = false;
    this.touchBrake = false;
    this.touchSteer = 0;
    this.cameraYawDelta = 0;
    this.cameraPitchDelta = 0;
    this.cameraZoomDelta = 0;
  }
}

export const inputHub = new InputHub();
