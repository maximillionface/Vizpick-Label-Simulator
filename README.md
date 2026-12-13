# ID ArUco Encoder

A dependency-free browser tool that turns an inventory ID into two OpenCV ArUco `DICT_5X5_1000` markers. Open `index.html` directly, or serve this directory with a static web server.

## Encoding

The tool writes the value as a zero-padded 20-bit binary number and splits it into two 10-bit IDs:

- `A = floor(value / 1024)`
- `B = value % 1024`
- Decode with `(A × 1024) + B`

For the supplied sample, `916757` becomes binary `11011111110100010101`, so marker A is ID `895` and marker B is ID `277`.

OpenCV's `DICT_5X5_1000` contains IDs `0–999`, not all possible 10-bit IDs. Therefore, values whose A or B chunk is `1000–1023` cannot be represented with this predefined dictionary. The highest valid value is `1023975`, but there are unsupported gaps below it; direct input reports them. Full 7-digit ranges through `9999999` require a different encoding (such as three standard markers).

## Dictionary data

The included rotation-zero codewords come from OpenCV's [`DICT_5X5_1000_BYTES`](https://github.com/opencv/opencv/blob/4.x/modules/objdetect/src/aruco/predefined_dictionaries.hpp) table. OpenCV's dictionary implementation and license terms are available [here](https://github.com/opencv/opencv/blob/4.x/modules/objdetect/src/aruco/aruco_dictionary.cpp) and [here](https://github.com/opencv/opencv/blob/4.x/LICENSE). The app runs locally with no network requests or third-party runtime libraries. It includes copy-ID and print-friendly PNG export actions.
