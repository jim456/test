"""
Scratch / line defect removal module.
Detects linear artifacts (scratches, folds, scan lines) and removes them
via OpenCV inpainting.
Uses: OpenCV Hough lines + morphological operations + inpainting
"""
import cv2
import numpy as np


def remove_scratches(
    img_array: np.ndarray,
    sensitivity: int = 30,
    min_length: int = 40,
    thickness: int = 3,
    inpaint_radius: int = 5,
) -> np.ndarray:
    """
    Detect and remove linear scratches from image.

    Args:
        img_array: BGR image as numpy array
        sensitivity: Edge detection sensitivity (lower = more edges detected)
        min_length: Minimum scratch length in pixels
        thickness: Mask dilation thickness around detected lines
        inpaint_radius: Inpainting neighbourhood radius

    Returns:
        Restored BGR image as numpy array
    """
    gray = cv2.cvtColor(img_array, cv2.COLOR_BGR2GRAY)

    # Build scratch mask using two complementary methods
    mask_edges = _detect_by_edges(gray, sensitivity, min_length, thickness)
    mask_morpho = _detect_by_morphology(gray, sensitivity, thickness)

    combined = cv2.bitwise_or(mask_edges, mask_morpho)

    if combined.sum() == 0:
        return img_array.copy()

    result = cv2.inpaint(img_array, combined, inpaint_radius, cv2.INPAINT_TELEA)
    return result


def _detect_by_edges(
    gray: np.ndarray, sensitivity: int, min_length: int, thickness: int
) -> np.ndarray:
    """Use Canny + probabilistic Hough to detect line-like scratches."""
    blurred = cv2.GaussianBlur(gray, (3, 3), 0)
    edges = cv2.Canny(blurred, sensitivity, sensitivity * 2)

    mask = np.zeros_like(gray)
    lines = cv2.HoughLinesP(
        edges,
        rho=1,
        theta=np.pi / 180,
        threshold=30,
        minLineLength=min_length,
        maxLineGap=10,
    )
    if lines is not None:
        for line in lines:
            x1, y1, x2, y2 = line[0]
            cv2.line(mask, (x1, y1), (x2, y2), 255, thickness)

    return mask


def _detect_by_morphology(
    gray: np.ndarray, sensitivity: int, thickness: int
) -> np.ndarray:
    """
    Detect thin bright or dark linear structures using morphological operations.
    Effective for vertical/horizontal scan artifacts.
    """
    mask = np.zeros_like(gray)

    for angle in [0, 90]:  # horizontal and vertical kernels
        ksize = 21
        if angle == 0:
            kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (ksize, 1))
        else:
            kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (1, ksize))

        # Bright lines (tophat)
        tophat = cv2.morphologyEx(gray, cv2.MORPH_TOPHAT, kernel)
        _, bright_mask = cv2.threshold(tophat, sensitivity, 255, cv2.THRESH_BINARY)

        # Dark lines (blackhat)
        blackhat = cv2.morphologyEx(gray, cv2.MORPH_BLACKHAT, kernel)
        _, dark_mask = cv2.threshold(blackhat, sensitivity, 255, cv2.THRESH_BINARY)

        combined = cv2.bitwise_or(bright_mask, dark_mask)

        # Dilate to cover the line width
        dilate_kernel = cv2.getStructuringElement(
            cv2.MORPH_RECT, (thickness, thickness)
        )
        combined = cv2.dilate(combined, dilate_kernel, iterations=1)
        mask = cv2.bitwise_or(mask, combined)

    return mask
