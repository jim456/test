"""
Smart recrop module.
Automatically detects and removes black/white borders, tilted scans, and
provides manual crop support.
Uses: OpenCV contour detection + perspective transform
"""
import cv2
import numpy as np


def smart_recrop(
    img_array: np.ndarray,
    auto_deskew: bool = True,
    remove_border: bool = True,
    border_threshold: int = 20,
    manual_crop: dict | None = None,
) -> np.ndarray:
    """
    Smart crop: remove borders, deskew, or apply manual crop.

    Args:
        img_array: BGR image as numpy array
        auto_deskew: Auto detect and correct tilt
        remove_border: Remove uniform dark/light borders
        border_threshold: Colour distance from black/white to be considered border
        manual_crop: Optional dict with keys x, y, width, height (pixels)

    Returns:
        Cropped/deskewed BGR image as numpy array
    """
    result = img_array.copy()

    if manual_crop:
        result = _apply_manual_crop(result, manual_crop)
    else:
        if remove_border:
            result = _remove_borders(result, border_threshold)
        if auto_deskew:
            result = _deskew(result)

    return result


def _apply_manual_crop(img: np.ndarray, crop: dict) -> np.ndarray:
    """Apply a manually-specified crop rectangle."""
    h, w = img.shape[:2]
    x = max(0, int(crop.get("x", 0)))
    y = max(0, int(crop.get("y", 0)))
    cw = min(int(crop.get("width", w)), w - x)
    ch = min(int(crop.get("height", h)), h - y)
    if cw <= 0 or ch <= 0:
        return img
    return img[y: y + ch, x: x + cw]


def _remove_borders(img: np.ndarray, threshold: int) -> np.ndarray:
    """
    Remove uniform-coloured borders (black or white scanner borders).
    Works by finding the largest non-border content bounding box.
    """
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Binary mask: pixels that are NOT border (not very dark, not very bright)
    _, not_black = cv2.threshold(gray, threshold, 255, cv2.THRESH_BINARY)
    _, not_white = cv2.threshold(gray, 255 - threshold, 255, cv2.THRESH_BINARY_INV)
    content_mask = cv2.bitwise_or(not_black, not_white)

    # Morphological closing to fill small holes
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (15, 15))
    content_mask = cv2.morphologyEx(content_mask, cv2.MORPH_CLOSE, kernel)

    coords = cv2.findNonZero(content_mask)
    if coords is None:
        return img

    x, y, w, h = cv2.boundingRect(coords)
    # Add small padding back
    pad = 4
    x = max(0, x - pad)
    y = max(0, y - pad)
    w = min(img.shape[1] - x, w + pad * 2)
    h = min(img.shape[0] - y, h + pad * 2)
    return img[y: y + h, x: x + w]


def _deskew(img: np.ndarray) -> np.ndarray:
    """
    Detect and correct small rotation angles in scanned images.
    Uses Hough line detection to find dominant angle.
    """
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 50, 150, apertureSize=3)

    lines = cv2.HoughLines(edges, 1, np.pi / 180, threshold=100)
    if lines is None:
        return img

    angles = []
    for line in lines[:50]:  # use up to 50 strongest lines
        _, theta = line[0]
        # Convert to degrees relative to horizontal
        angle = np.degrees(theta) - 90
        if -45 < angle < 45:
            angles.append(angle)

    if not angles:
        return img

    median_angle = float(np.median(angles))

    # Don't correct if angle is negligible
    if abs(median_angle) < 0.5:
        return img

    h, w = img.shape[:2]
    center = (w // 2, h // 2)
    rotation_matrix = cv2.getRotationMatrix2D(center, median_angle, 1.0)
    rotated = cv2.warpAffine(
        img,
        rotation_matrix,
        (w, h),
        flags=cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_REPLICATE,
    )
    return rotated
