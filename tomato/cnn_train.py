# -*- coding: utf-8 -*-
"""
purity kerubo
boaz argut
Updated with Model Checkpointing and Full Saving
"""

from keras.models import Sequential
from keras.layers import Conv2D, MaxPooling2D, Flatten, Dense, Dropout, Input
from keras.callbacks import ModelCheckpoint
import numpy as np

# Initializing the CNN
np.random.seed(1337)
classifier = Sequential()

# Modern Keras Input layer
classifier.add(Input(shape=(128, 128, 3)))

classifier.add(Conv2D(32, (3, 3), activation='relu'))
classifier.add(MaxPooling2D(pool_size=(2, 2)))

classifier.add(Conv2D(16, (3, 3), activation='relu'))
classifier.add(MaxPooling2D(pool_size=(2, 2)))

classifier.add(Conv2D(8, (3, 3), activation='relu'))
classifier.add(MaxPooling2D(pool_size=(2, 2)))

classifier.add(Flatten())

classifier.add(Dense(units=128, activation='relu'))
classifier.add(Dropout(rate=0.5))

# Output layer for 10 classes
classifier.add(Dense(units=10, activation='softmax'))

classifier.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])
print(classifier.summary())

# Part 2 - Data Preparation
from tensorflow.keras.preprocessing.image import ImageDataGenerator

train_datagen = ImageDataGenerator(
        rescale=1./255,
        shear_range=0.2,
        zoom_range=0.2,
        horizontal_flip=True)

test_datagen = ImageDataGenerator(rescale=1./255)

training_set = train_datagen.flow_from_directory(
        'train',
        target_size=(128, 128),
        batch_size=64,
        class_mode='categorical')

test_set = test_datagen.flow_from_directory(
        'val',
        target_size=(128, 128),
        batch_size=64,
        class_mode='categorical')

# --- NEW: Setup Checkpoints ---
# This saves the entire model (weights + architecture) to 'best_potato_model.keras'
# It only overwrites the file if the validation accuracy improves
checkpoint = ModelCheckpoint(
    filepath='best_potato_model.keras',
    monitor='val_accuracy',
    verbose=1,
    save_best_only=True,
    mode='max'
)

# Part 3 - Training
classifier.fit(
        training_set,
        steps_per_epoch=len(training_set),
        epochs=50,
        validation_data=test_set,
        validation_steps=len(test_set),
        callbacks=[checkpoint]) # Added the callback here

# Final Save (Saves the model as it is at Epoch 50)
classifier.save('final_potato_model.keras')
print('Saved final trained model as final_potato_model.keras')




