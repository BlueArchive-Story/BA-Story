export function isVerticalDominantGesture(deltaX, deltaY) {
    return Math.abs(deltaY) > Math.abs(deltaX);
}
