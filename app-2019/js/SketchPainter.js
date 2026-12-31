// TODO
class SketchPainter {
    constructor(params) {
        this.container = (params.container !== undefined) ? params.container : document.createElement('div');
        this.controlContainer = (params.controlContainer !== undefined) ? params.controlContainer : document.createElement('div');

        this.canvas = document.createElement('canvas');
        this.canvas.width = (params.width !== undefined) ? params.width : 512;
        this.canvas.height = (params.height !== undefined) ? params.height : 512;
        this.context = this.canvas.getContext('2d');

        this.container.appendChild(this.canvas);

        this.updateFn = params.updateFn;

        this.canvas.painter2d = this;

        // Click and Drag 
        this._clickX = new Array();
        this._clickY = new Array();
        this._clickDrag = new Array();
        this._clickColor = new Array();
        this._clickSize = new Array();

        // Toggle for painting
        this._isPainting = false;
        this.curColor = 'white';
        this.curSize = 4;

        // On Mouse Down
        this.canvas.onmousedown = function (e) {
            let painter = this.painter2d;
            let mouseX = e.pageX - this.offsetLeft;
            let mouseY = e.pageY - this.offsetTop;

            painter._isPainting = true;

            painter.addClick(mouseX, mouseY);
            painter.redrawCanvas();
        };

        // On Mouse Move
        this.canvas.onmousemove = function (e) {
            let painter = this.painter2d;
            if (painter._isPainting) {
                let mouseX = e.pageX - this.offsetLeft;
                let mouseY = e.pageY - this.offsetTop;

                painter.addClick(mouseX, mouseY, true);
                painter.redrawCanvas();
            }
        };

        // On Mouse Up
        this.canvas.onmouseup = function (e) {
            let painter = this.painter2d;

            // If you lift the mouse, you are no longer painting
            painter._isPainting = false;
            painter.updateFn();
        };

        // On Mouse Leave
        this.canvas.onmouseleave = function (e) {
            let painter = this.painter2d;

            // If you leave the canvas, you are no longer painting
            painter._isPainting = false;
            painter.updateFn();
        };

        this.buildUI();
        this.resetCanvas();

    }

    // Add a click
    addClick(x, y, dragging) {
        this._clickX.push(x);
        this._clickY.push(y);
        this._clickDrag.push(dragging);
        this._clickColor.push(this.curColor);
        this._clickSize.push(this.curSize);
    }

    // Clears the Canvas
    resetCanvas() {
        // this.context.clearRect(0, 0, this.context.canvas.width, this.context.canvas.height);
        this.context.fillStyle = "black";
        this.context.fillRect(0, 0, this.context.canvas.width, this.context.canvas.height);
        this._clickX = new Array();
        this._clickY = new Array();
        this._clickDrag = new Array();
        this._clickColor = new Array();
        this._clickSize = new Array();
    }

    // Redraw the Cnavas
    redrawCanvas() {
        // console.log(this.curColor + ' - ' + this.curSize);
        // this.context.clearRect(0, 0, this.context.canvas.width, this.context.canvas.height);
        this.context.fillStyle = "black";
        this.context.fillRect(0, 0, this.context.canvas.width, this.context.canvas.height);
        this.context.lineJoin = 'round';

        for (var i = 0; i < this._clickX.length; i++) {
            this.context.beginPath();
            if (this._clickDrag[i] && i) {
                this.context.moveTo(this._clickX[i - 1], this._clickY[i - 1]);
            } else {
                this.context.moveTo(this._clickX[i] - 1, this._clickY[i]);
            }
            this.context.lineTo(this._clickX[i], this._clickY[i]);
            this.context.closePath();
            this.context.strokeStyle = this._clickColor[i];
            this.context.lineWidth = this._clickSize[i];
            this.context.stroke();
        }
    }

    buildUI() {
        // Clear Button
        const clearButton = document.createElement('button');
        clearButton.grid = this;
        clearButton.innerText = 'clear'
        clearButton.className = 'tab sketch';
        clearButton.onclick = function () {
            this.grid.resetCanvas();
        }
        this.controlContainer.appendChild(clearButton);

        // Draw 6pt Tool
        const draw6Button = document.createElement('button');
        draw6Button.grid = this;
        this.activeTool = draw6Button;
        draw6Button.innerText = 'draw ' + this.curSize;
        draw6Button.className = 'tab sketch active';
        draw6Button.onclick = function () {
            this.grid.activeTool.className = 'tab sketch'
            this.grid.activeTool = this;
            this.className = 'tab sketch active'
            this.grid.curColor = 'white';
            this.grid.redrawCanvas();
        }
        this.controlContainer.appendChild(draw6Button);

        // Erase Tool
        const eraseButton = document.createElement('button');
        eraseButton.grid = this;
        eraseButton.innerText = 'erase ' + this.curSize;
        eraseButton.className = 'tab sketch';
        eraseButton.onclick = function () {
            this.grid.activeTool.className = 'tab sketch'
            this.grid.activeTool = this;
            this.className = 'tab sketch active'
            this.grid.curColor = 'black';
        }
        this.controlContainer.appendChild(eraseButton);

        // Thiner Tool
        const thinnerButton = document.createElement('button');
        thinnerButton.grid = this;
        thinnerButton.innerText = 'brush--'
        thinnerButton.className = 'tab sketch';
        thinnerButton.onclick = function () {
            if (this.grid.curSize > 2) this.grid.curSize = Math.floor(this.grid.curSize / 1.5);
            draw6Button.innerText = 'draw ' + this.grid.curSize;
            eraseButton.innerText = 'erase ' + this.grid.curSize;
            // this.grid.redrawCanvas();
        }
        this.controlContainer.appendChild(thinnerButton);

        // Thicker Tool
        const thickerButton = document.createElement('button');
        thickerButton.grid = this;
        thickerButton.innerText = 'brush++'
        thickerButton.className = 'tab sketch';
        thickerButton.onclick = function () {
            if (this.grid.curSize < 100) this.grid.curSize = Math.floor(this.grid.curSize * 1.5);
            draw6Button.innerText = 'draw ' + this.grid.curSize;
            eraseButton.innerText = 'erase ' + this.grid.curSize;
        }
        this.controlContainer.appendChild(thickerButton);





    }

    // Required
    getImgData() {
        return this.context.getImageData(0, 0, this.canvas.width, this.canvas.height);
    }

}