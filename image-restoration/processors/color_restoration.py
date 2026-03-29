"""
Color restoration module.
Handles: faded colors, color cast correction, contrast enhancement,
white balance, and saturation restoration.
Uses: OpenCV, NumPy, Pillow
"""
import cv2
import numpy as np
from PIL import Image, ImageEnhance


def restore_colors(
    img_array: np.ndarray,
    brightness: float = 1.0,
    contrast: float = 1.2,
    saturation: float = 1.4,
    auto_white_balance: bool = True,
    clahe: bool = True,
) -> np.ndarray:
    """
    Restore and enhance image colors.

    Args:
        img_array: BGR image as numpy array
        brightness: Brightness factor (1.0 = original)
        contrast: Contrast factor (1.0 = original)
        saturation: Saturation factor (1.0 = original)
        auto_white_balance: Apply grey-world white balance
        clahe: Apply CLAHE contrast enhancement

    Returns:
        Processed BGR image as numpy array
    """
    result = img_array.copy()

    # Auto white balance using grey-world assumption
    if auto_white_balance:
        result = _grey_world_white_balance(result)

    # CLAHE on LAB lightness channel
    if clahe:
        result = _apply_clahe(result)

    # Convert to PIL for brightness/contrast/saturation adjustments
    pil_img = Image.fromarray(cv2.cvtColor(result, cv2.COLOR_BGR2RGB))

    if brightness != 1.0:
        pil_img = ImageEnhance.Brightness(pil_img).enhance(brightness)
    if contrast != 1.0:
        pil_img = ImageEnhance.Contrast(pil_img).enhance(contrast)
    if saturation != 1.0:
        pil_img = ImageEnhance.Color(pil_img).enhance(saturation)

    result = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)
    return result


def _grey_world_white_balance(img: np.ndarray) -> np.ndarray:
    """Grey-world white balance correction."""
    img_float = img.astype(np.float32)
    avg_b = np.mean(img_float[:, :, 0])
    avg_g = np.mean(img_float[:, :, 1])
    avg_r = np.mean(img_float[:, :, 2])
    avg = (avg_b + avg_g + avg_r) / 3.0

    img_float[:, :, 0] = np.clip(img_float[:, :, 0] * (avg / (avg_b + 1e-6)), 0, 255)
    img_float[:, :, 1] = np.clip(img_float[:, :, 1] * (avg / (avg_g + 1e-6)), 0, 255)
    img_float[:, :, 2] = np.clip(img_float[:, :, 2] * (avg / (avg_r + 1e-6)), 0, 255)
    return img_float.astype(np.uint8)


def _apply_clahe(img: np.ndarray) -> np.ndarray:
    """Apply CLAHE (Contrast Limited Adaptive Histogram Equalization) in LAB space."""
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    l_channel, a_channel, b_channel = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l_channel = clahe.apply(l_channel)
    lab = cv2.merge([l_channel, a_channel, b_channel])
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
