import numpy as np
from osgeo import gdal
from PIL import Image, ImageFilter

directory = '../public/Yos/raw'
file = 'Yos_Topo_Final'

geo = gdal.Open('%s/%s.img' % (directory, file))
data_arr = geo.ReadAsArray()

# Scaling function
def scale_array(X, x_min, x_max):
    nom = (X-X.min())*(x_max-x_min)
    denom = X.max() - X.min()
    denom = denom + (denom is 0)
    return x_min + nom / denom

# Set Val in np array to new val
def set_data_val(X, val, new_val):
    for i in range(0, X.shape[0]):
        for j in range(0, X.shape[1]):
            if X[i][j] == val:
                X[i][j] = new_val

patch = data_arr.copy()



# d_min = patch.min()
# if d_min < -3.4e30:
#     set_data_val(patch, d_min, 0.0)

# for i in range(0, patch.shape[0]):
#     for j in range(0, patch.shape[1]):
#         if patch[i][j] == 1: patch[i][j] = 255


#?? CONTOUR 100
# for i in range(0, patch.shape[0]):
#     for j in range(0, patch.shape[1]):
#         if patch[i][j] > 65000 or patch[i][j] == 0: patch[i][j] = 0
#         else: patch[i][j] = 255

#?? GRID
reduce = 255
patch = scale_array(patch, 0, 2)
patch = patch.astype(np.uint8)
patch = patch.astype(np.float)
patch = scale_array(patch, 0, 255)
patch = patch.astype(np.uint8)
image = Image.fromarray(patch, mode='L')
image = image.resize((reduce, reduce), resample=Image.HAMMING)

# for i in range(0, reduce):
#     for j in range(0, reduce):
#         val = image.getpixel((i, j))
#         if val < 128: val = 0
#         else: val = 255
#         image.putpixel((i, j), val)




patch_size = 10200

# patch = scale_array(patch, 0, 256)
# patch = patch.astype(np.uint8)
# image = Image.fromarray(patch, mode='L')
image = image.resize((patch_size, patch_size), resample=Image.BOX)

image.save('%s/%s_GRID8BIN.png' % (directory, file))