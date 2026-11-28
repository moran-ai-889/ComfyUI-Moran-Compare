import os
import time
import numpy as np
from PIL import Image
import folder_paths


class MoranCompare:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "image_1": ("IMAGE",),
                "image_2": ("IMAGE",),
            },
            "optional": {
                "image_3": ("IMAGE",),
                "image_4": ("IMAGE",),
                "image_5": ("IMAGE",),
                "image_6": ("IMAGE",),
            }
        }

    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("compare_files",)
    FUNCTION = "save"
    CATEGORY = "墨染/对比"
    DESCRIPTION = "墨染 滑动对比：执行后点节点上的按钮打开对比窗口"

    def save(self, image_1, image_2, image_3=None, image_4=None,
             image_5=None, image_6=None):
        imgs = [i for i in [image_1, image_2, image_3, image_4, image_5, image_6]
                if i is not None]

        out_dir = folder_paths.get_output_directory()
        os.makedirs(out_dir, exist_ok=True)
        stamp = time.strftime("%Y%m%d_%H%M%S")

        names = []
        for idx, t in enumerate(imgs, 1):
            arr = (t[0].cpu().numpy() * 255).astype(np.uint8)
            fname = f"moran_cmp_{stamp}_{idx}.png"
            Image.fromarray(arr).save(os.path.join(out_dir, fname))
            names.append(fname)

        return (",".join(names),)


NODE_CLASS_MAPPINGS = {"MoranCompare": MoranCompare}
NODE_DISPLAY_NAME_MAPPINGS = {"MoranCompare": "墨染 滑动对比"}