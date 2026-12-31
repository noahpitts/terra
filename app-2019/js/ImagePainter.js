
// TODO
class ImagePainter {
    constructor(params) {
        this.container = (params.container !== undefined) ? params.container : document.createElement('div');
        this.controlContainer = (params.controlContainer !== undefined) ? params.controlContainer : document.createElement('div');

        this.canvas = document.createElement('canvas');
        this.canvas.width = (params.width !== undefined) ? params.width : 512;
        this.canvas.height = (params.height !== undefined) ? params.height : 512;
        this.context = this.canvas.getContext('2d');

        this.container.appendChild(this.canvas);
    }

    // Required
    getImgData() {
        return this.context.getImageData(0, 0, this.canvas.width, this.canvas.height);
    }

}