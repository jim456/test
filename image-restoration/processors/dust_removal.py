"""
Dust removal module.
Detects and removes small dark/bright dust spots from scanned images.
Uses: OpenCV morphological operations + inpainting
"""
import cv2
import numpy as np


def remove_dust(
    img_array: np.ndarray,
    dust_size: int = 3,
    sensitivity: int = 25,
    inpaint_radius: int = 3,
) -> np.ndarray:
    """
    Detect and remove dust particles from image.

    Args:
        img_array: BGR image as numpy array
        dust_size: Max size of dust particles (pixels)
        sensitivity: Threshold sensitivity (lower = more aggressive)
        inpaint_radius: Inpainting neighbourhood radius

    Returns:
        Cleaned BGR image as numpy array
    """
    gray = cv2.cvtColor(img_array, cv2.COLOR_BGR2GRAY)

    # Detect dark dust spots
    dark_mask = _detect_dark_spots(gray, dust_size, sensitivity)

    # Detect bright dust / lens flare spots
    bright_mask = _detect_bright_spots(gray, dust_size, sensitivity)

    combined_mask = cv2.bitwise_or(dark_mask, bright_mask)

    # Dilate slightly to cover edges of spots
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    combined_mask = cv2.dilate(combined_mask, kernel, iterations=1)

    if combined_mask.sum() == 0:
        return img_array.copy()

    result = cv2.inpaint(img_array, combined_mask, inpaint_radius, cv2.INPAINT_TELEA)
    return result


def _detect_dark_spots(gray: np.ndarray, max_size: int, sensitivity: int) -> np.ndarray:
    """Detect small dark spots using morphological black-hat transform."""
    kernel_size = max_size * 2 + 1
    kernel = cv2.getStructuringElement(
        cv2.MORPH_ELLIPSE, (kernel_size, kernel_size)
    )
    blackhat = cv2.morphologyEx(gray, cv2.MORPH_BLACKHAT, kernel)
    _, mask = cv2.threshold(blackhat, sensitivity, 255, cv2.THRESH_BINARY)

    # Remove large connected components (not dust)
    mask = _filter_by_size(mask, min_area=1, max_area=max_size * max_size * 4)
    return mask


def _detect_bright_spots(
    gray: np.ndarray, max_size: int, sensitivity: int
) -> np.ndarray:
    """Detect small bright spots using morphological top-hat transform."""
    kernel_size = max_size * 2 + 1
    kernel = cv2.getStructuringElement(
        cv2.MORPH_ELLIPSE, (kernel_size, kernel_size)
    )
    tophat = cv2.morphologyEx(gray, cv2.MORPH_TOPHAT, kernel)
    _, mask = cv2.threshold(tophat, sensitivity, 255, cv2.THRESH_BINARY)
    mask = _filter_by_size(mask, min_area=1, max_area=max_size * max_size * 4)
    return mask


def _filter_by_size(
    mask: np.ndarray, min_area: int = 1, max_area: int = 200
) -> np.ndarray:
    """Keep only connected components within the given area range."""
    output = np.zeros_like(mask)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(
        mask, connectivity=8
    )
    for label in range(1, num_labels):
        area = stats[label, cv2.CC_STAT_AREA]
        if min_area <= area <= max_area:
            output[labels == label] = 255
    return output
