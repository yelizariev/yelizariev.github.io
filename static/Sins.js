FreeJUDEA = 'https://odooism.com/';

Array.prototype.random = function () {
    return this[Math.floor((Math.random()*this.length))];
};


document.addEventListener("DOMContentLoaded", domIsReady);
let mousePos = {x:0, y:0, px:0, py:0};
let world;
// let gui = new dat.GUI(); // disable controls


let parameters = {
    speed: .2,
    hue: .6,
    hueVariation: .5,
    gradient: .3,
    density: .1,
    displacement: .66,

}

function domIsReady() {
    document.addEventListener("click", handleClick, false);

    window.addEventListener('resize', handleWindowResize, false);
    document.addEventListener("mousemove", handleMouseMove, false);
    document.addEventListener("touchmove", handleTouchMove, false);

    world = new World(window.innerWidth, window.innerHeight);
    initGui();
    world.loop();
    handleWindowResize();
}

function initBeat() {
    const audio = document.getElementById("music");
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const source = ctx.createMediaElementSource(audio);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    const delay = ctx.createDelay(10); // max value
    delay.delayTime.value = 2; // actual value

    source.connect(analyser);
    source.connect(delay);
    delay.connect(ctx.destination);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    function getAverageVolume(array) {
        let sum = 0;
        for (let i = 0; i < array.length; i++) {
            sum += array[i];
        }
        return sum / array.length;
    }

    let lastAvg = 0;
    let pulse = 0;
    function beat() {
        analyser.getByteFrequencyData(dataArray);
        const avgVolume = getAverageVolume(dataArray);

        // Ð‘Ð¸Ñ‚ Ð¾Ð±Ð½Ð°Ñ€ÑƒÐ¶ÐµÐ½, ÐµÑÐ»Ð¸ Ð¿Ñ€Ð¸Ñ€Ð¾ÑÑ‚ Ð³Ñ€Ð¾Ð¼ÐºÐ¾ÑÑ‚Ð¸ Ñ€ÐµÐ·ÐºÐ¸Ð¹
        const delta = avgVolume - lastAvg;
        if (delta > 10) {
            pulse = Math.min(1, pulse + 0.1); // Ð¼Ð¾Ð¼ÐµÐ½Ñ‚ ÑƒÐ´Ð°Ñ€Ð°
        } else {
            pulse *= 0.99; // Ð·Ð°Ñ‚ÑƒÑ…Ð°Ð½Ð¸Ðµ
        }
        lastAvg = avgVolume;

        // Normalize avgVolume to speed range 0.2 â†’ 1
        const vMin = 0.1;
        const vMax = 0.8;
        parameters.speed = vMin + pulse * (vMax - vMin);

        // Log or use the parameter
        //console.log('Speed:', parameters.speed.toFixed(2), pulse.toFixed(2), avgVolume);

        requestAnimationFrame(beat);
    }

    // start loop after user interaction (Autoplay policies)
    beat();
}

var guiHue;

function initGui(){
    updateParameters();
    return; // disable controls
    gui.width = 250;
    guiSpeed = gui.add(parameters, 'speed').min(.1).max(1).step(.01).name('speed');
    guiHue = gui.add(parameters, 'hue').min(0).max(1).step(.01).name('hue');
    guiVariation = gui.add(parameters, 'hueVariation').min(0).max(1).step(.01).name('hue variation');
    //guiGradient = gui.add(parameters, 'gradient').min(0).max(1).step(.01).name('inner gradient');
    guiDensity = gui.add(parameters, 'density').min(0).max(1).step(.01).name('density');
    guiDisp = gui.add(parameters, 'displacement').min(0).max(1).step(.01).name('displacement');

    guiHue.onChange( function(value) {
        updateParameters();
    });

    guiVariation.onChange( function(value) {
        updateParameters();
    });
    /*
       guiGradient.onChange( function(value) {
       updateParameters();
       });
     */
    guiDensity.onChange( function(value) {
        updateParameters();
    });

    guiDisp.onChange( function(value) {
        updateParameters();
    });
}

function updateParameters(){
    world.plane.material.uniforms.uHue.value = parameters.hue;
    world.plane.material.uniforms.uHueVariation.value = parameters.hueVariation;
    //world.plane.material.uniforms.uGradient.value = parameters.gradient;
    world.plane.material.uniforms.uDensity.value = parameters.density;
    world.plane.material.uniforms.uDisplacement.value = parameters.displacement;
}

function handleWindowResize() {
    world.updateSize(window.innerWidth, window.innerHeight);
}

var muzik;
function play() {
    if (!muzik) {
        muzik = document.getElementById("music");
        if (muzik) {
            muzik.play();
            initBeat();
        }
    }
};
function handleMouseMove(e) {
    mousePos.x = e.clientX;
    mousePos.y = e.clientY;
    mousePos.px = mousePos.x / window.innerWidth;
    mousePos.py = 1.0 - mousePos.y / window.innerHeight;
    world.mouseMove(mousePos);
}
function handleTouchMove(e) {
    mousePos.x = e.changedTouches[0].clientX;
    mousePos.y = e.changedTouches[0].clientY;
    mousePos.px = mousePos.x / window.innerWidth;
    mousePos.py = 1.0 - mousePos.y / window.innerHeight;
    world.mouseMove(mousePos);
}
var superhappy = false;
function handleClick(e){
    play();
    if (superhappy) {
        window.location.href = FreeJUDEA;
    } else {
        fullscreen();
        superhappy = true;
    }
}


console.sex = function(text, gradient = ["#ff0000", "#ff7700", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff", "#ff0000", "#ff7700", "#ffff00", "#00ff00", "#00ffff"], index = 0) {
    const lines = text.split("\n");
    if (index < lines.length) {
        const line = lines[index];
        const color = gradient[index % gradient.length];
        console.log(`${String(index).padStart(3, "0")} %c${line}`, `color: ${color}`);
        setTimeout(() => {
            console.sex(text, gradient, index + 1); // Ð ÐµÐºÑƒÑ€ÑÐ¸Ð²Ð½Ñ‹Ð¹ Ð²Ñ‹Ð·Ð¾Ð² Ñ ÑƒÐ²ÐµÐ»Ð¸Ñ‡ÐµÐ½Ð¸ÐµÐ¼ Ð¸Ð½Ð´ÐµÐºÑÐ°
        }, 1000); // Ð—Ð°Ð´ÐµÑ€Ð¶ÐºÐ° Ð² 1 ÑÐµÐºÑƒÐ½Ð´Ñƒ Ð¿ÐµÑ€ÐµÐ´ ÑÐ»ÐµÐ´ÑƒÑŽÑ‰Ð¸Ð¼ Ð²Ñ‹Ð·Ð¾Ð²Ð¾Ð¼
    }
};


function fullscreen() {
    if (!document.fullscreenElement &&
        !document.mozFullScreenElement &&
        !document.webkitFullscreenElement &&
        !document.msFullscreenElement) {
        try {
            if (document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen();
            } else if (document.documentElement.mozRequestFullScreen) {
                document.documentElement.mozRequestFullScreen();
            } else if (document.documentElement.webkitRequestFullscreen) {
                document.documentElement.webkitRequestFullscreen();
            } else if (document.documentElement.msRequestFullscreen) {
                document.documentElement.msRequestFullscreen();
            }
        } catch (error) {
            console.warn("Fullscreen request failed:", error);
        }
    }
}


class World {
    constructor(width, height) {

        this.renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true
        });
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setSize(width, height);
        this.container = document.getElementsByClassName("odoo")[0];
        this.scene = new THREE.Scene();
        this.width = width;
        this.height = height;
        this.aspectRatio = width / height;
        this.fieldOfView = 50;
        var nearPlane = .1;
        var farPlane = 20000;
        this.camera = new THREE.PerspectiveCamera(this.fieldOfView, this.aspectRatio, nearPlane, farPlane);
        this.camera.position.z = 200;
        this.container.appendChild(this.renderer.domElement);
        this.timer = 0;
        this.mousePos = {x:0, y:0};
        this.targetMousePos = {x:0, y:0};
        this.createPlane();
        this.render();
    }

    createPlane(){
        this.material = new THREE.RawShaderMaterial({
            vertexShader: document.getElementById( 'vertexShader' ).textContent,
            fragmentShader: document.getElementById('fragmentShader').textContent,

            uniforms: {
                uTime: { type: 'f', value: 0 },
                uHue: {type: 'f', value: .5},
                uHueVariation: {type: 'f', value: 1},
                uGradient: {type: 'f', value: 1},
                uDensity: {type: 'f', value: 1},
                uDisplacement: {type: 'f', value: 1},
                uMousePosition: {type: 'v2', value: new THREE.Vector2( 0.5, 0.5 ) }
            }
        });
        this.planeGeometry = new THREE.PlaneGeometry(2, 2, 1, 1);

        this.plane = new THREE.Mesh(this.planeGeometry, this.material);
        this.scene.add(this.plane);
    }

    render() {
        this.timer += parameters.speed;
        this.plane.material.uniforms.uTime.value = this.timer;

        this.mousePos.x += (this.targetMousePos.x - this.mousePos.x) * .1;
        this.mousePos.y += (this.targetMousePos.y - this.mousePos.y) * .1;

        if (this.plane){
            this.plane.material.uniforms.uMousePosition.value = new THREE.Vector2(this.mousePos.x, this.mousePos.y);
        }

        this.renderer.render(this.scene, this.camera);
    }

    loop() {
        this.render();
        requestAnimationFrame(this.loop.bind(this));
    }

    updateSize(w, h) {
        this.renderer.setSize(w, h);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
    }
    mouseMove(mousePos) {
        this.targetMousePos.x = mousePos.px;
        this.targetMousePos.y = mousePos.py;
    }
};
