# 1. 组控台节点
class GroupDeck:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {}}
    RETURN_TYPES = ()
    FUNCTION = "noop"
    CATEGORY = "Moran/Utils"
    OUTPUT_NODE = False
    def noop(self):
        return ()

# 2. 多路提示词节点
class MoranMultiPrompt:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "text_1": ("STRING", {"multiline": True, "default": "", "placeholder": "正向提示词 1..."}),
                "text_2": ("STRING", {"multiline": True, "default": "", "placeholder": "正向提示词 2..."}),
                "text_3": ("STRING", {"multiline": True, "default": "", "placeholder": "负向提示词 / 补充..."}),
            }
        }
    RETURN_TYPES = ("STRING", "STRING", "STRING")
    RETURN_NAMES = ("提示词1", "提示词2", "提示词3")
    FUNCTION = "get_prompts"
    CATEGORY = "Moran/Utils"
    def get_prompts(self, text_1, text_2, text_3):
        return (text_1, text_2, text_3)

# 3. 新增：滑动对比节点
class MoranCompare:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {}}
    RETURN_TYPES = ()
    FUNCTION = "noop"
    CATEGORY = "Moran/Utils"
    OUTPUT_NODE = False
    def noop(self):
        return ()

# 注册节点
NODE_CLASS_MAPPINGS = {
    "GroupDeck": GroupDeck,
    "MoranMultiPrompt": MoranMultiPrompt,
    "MoranCompare": MoranCompare
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "GroupDeck": "★ 墨染组控台 (多面板分组)",
    "MoranMultiPrompt": "★ 墨染多路提示词 (可连线)",
    "MoranCompare": "★ 墨染滑动对比 (画布节点)"
}

WEB_DIRECTORY = "./web"

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]