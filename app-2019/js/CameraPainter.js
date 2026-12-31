
// TODO
class CameraPainter {
    constructor(params) {
        this.container = (params.container !== undefined) ? params.container : document.createElement('div');
        this.controlContainer = (params.controlContainer !== undefined) ? params.controlContainer : document.createElement('div');

        this.canvas = document.createElement('canvas');
        this.canvas.width = (params.width !== undefined) ? params.width : 512;
        this.canvas.height = (params.height !== undefined) ? params.height : 512;
        const context = this.canvas.getContext('2d');
        this.context = context;
        this.container.appendChild(this.canvas);

        const video = document.createElement('video');
        video.context = context
        const vendorURL = window.URL || window.webkitURL;

        navigator.getMedia = navigator.getUserMedia || navigator.webkitGetUserMedia || navigator.mozGetUserMedia || navigator.msGetUserMedia;

        navigator.getMedia({
            video: true,
            audio: false
        }, function (stream) {
            try {
                video.srcObject = stream;
            } catch (error) {
                video.src = vendorURL.createObjectURL(stream);
            }
            video.play();
        }, function (error) {
            // TODO: enter error here
            console.log(error.code);
        });

        this.video = video;

        function draw(video) {
            context.drawImage(video, 0, 0, 512, 512);
            setTimeout(draw, 30, video);
        }

        video.onplay = function () {
            draw(video);
        };


    }

    // Required
    getImgData() {
        return this.context.getImageData(0, 0, this.canvas.width, this.canvas.height);
    }



}










// (function () {
//     const video = document.getElementById('webcam-video');
//     const canvas = document.getElementById('webcam-canvas');
//     const context = canvas.getContext('2d');

//     const vendorURL = window.URL || window.webkitURL;

//     navigator.getMedia = navigator.getUserMedia || navigator.webkitGetUserMedia || navigator.mozGetUserMedia || navigator.msGetUserMedia;

//     navigator.getMedia({
//         video: true,
//         audio: false
//     }, function (stream) {
//         try {
//             video.srcObject = stream;
//         } catch (error) {
//             video.src = vendorURL.createObjectURL(stream);
//         }
//         video.play();
//     }, function (error) {
//         // TODO: enter error here
//         // console.log(error.code);
//     });

//     video.onplay = function () {
//         draw(this, context, 512, 512);
//     };

//     function draw(video, context, width, height) {
//         context.drawImage(video, 0, 0, width, height);
//         setTimeout(draw, 30, video, context, width, height);
//     }

// })();