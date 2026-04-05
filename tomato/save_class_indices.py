# -*- coding: utf-8 -*-
"""
save_class_indices.py
Run this ONCE after training to save your class mapping to disk.
It reads the 'train' folder structure and writes class_indices.json.

Usage:
    python save_class_indices.py
"""

import json
from tensorflow.keras.preprocessing.image import ImageDataGenerator

datagen = ImageDataGenerator(rescale=1./255)

train_gen = datagen.flow_from_directory(
    'train',
    target_size=(128, 128),
    batch_size=1,
    class_mode='categorical'
)

# Invert class_indices so it becomes  {index: class_name}
idx2class = {v: k for k, v in train_gen.class_indices.items()}

with open("class_indices.json", "w") as f:
    json.dump(idx2class, f, indent=2)

print("Saved class_indices.json:")
for idx in sorted(idx2class):
    print(f"  {idx}: {idx2class[idx]}")
