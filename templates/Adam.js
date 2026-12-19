import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';
import sha256 from 'https://cdn.skypack.dev/js-sha256';

function AngelTV(ANGELS, number, camera, controls){
    number = number % ANGELS.length;
    let angel = ANGELS[number];
    console.log("Angel №" + number, angel);
    camera.position.set(...angel.position);
    controls.target = new THREE.Vector3(...angel.target);
    controls.update();
}

function ShabbatTV(scene, book) {
    const source = document.getElementById(book.source_id);
    if (book.sky) {
        source.src = book.sky;
    }

    const video = document.getElementById(book.video_id);

    function startVideo() {
        if (book.playbackRate)
            video.playbackRate = book.playbackRate;
        video.currentTime = book.start || 0;
        video.play();
        console.log("The video has started playing.", source.src);
    }

    function onReady() {
        console.log("Video ready to play:", source.src);
        startVideo();
        // Убираем слушатели после первого срабатывания
        video.removeEventListener('loadedmetadata', onReady);
        video.removeEventListener('canplay', onReady);
        video.removeEventListener('canplaythrough', onReady);
    }
    // Check if the video is already loaded
    if (video.readyState >= 1) {
        startVideo();  // Video is already loaded, start immediately
    } else {
        // If not loaded, load and wait for metadata to be ready
        video.addEventListener('loadedmetadata', onReady);
        video.addEventListener('canplay', onReady);
        video.addEventListener('canplaythrough', onReady);
        video.load();
    }


    function setup() {
        // Calculate aspect ratio of the video
        const aspectRatio = video.videoWidth / video.videoHeight;

        let heightToFit = book.height;
        let widthToFit = book.width;
        if (book.align == "height"){
            widthToFit = aspectRatio * heightToFit;
        } else if (book.align == "width"){
            heightToFit = widthToFit / aspectRatio;
        }

        const texture = new THREE.VideoTexture(video);
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        //texture.format = THREE.RGBAFormat;

        const material = book.material(texture);;

        const geometry = new THREE.PlaneGeometry(widthToFit, heightToFit);

        const screen = new THREE.Mesh(geometry, material);
        if (book.rotation_order ) {
            screen.rotation.order = book.rotation_order;
        }

        screen.rotation.set(...book.rotation);
        screen.position.set(...book.position);

        scene.add(screen);

        return Promise.resolve(screen);
    }

    // If video metadata is already loaded, setup immediately
    if (video.readyState >= video.HAVE_METADATA) {
        return setup();
    }

    // Otherwise, setup after the metadata is loaded
    return new Promise(resolve => {
        video.addEventListener("loadedmetadata", function() {
            const screen = setup();
            resolve(screen);
        });
    });
}


async function PravdaTV(scene, Girls, Laptops) {
    function seat(laptop, girl) {
        const image = document.getElementById(laptop.img_id);
        if (!image) {
            console.log("PravdaTV issue", Girls, laptop);
        }
        image.src = girl;
        image.onload = function() {
            try {
                const texture = new THREE.Texture(image);
                texture.needsUpdate = true; // Important to update the texture after loading
                const material = laptop.material(texture);
                const aspectRatio = image.naturalWidth / image.naturalHeight;
                let widthToFit = laptop.width;
                let heightToFit = laptop.height;
                if (laptop.align == "height"){
                    widthToFit = aspectRatio * laptop.height;
                } else if (laptop.align == "width"){
                    heightToFit = laptop.width / aspectRatio;
                }

                const geometry = new THREE.PlaneGeometry(widthToFit, heightToFit);

                // Create and configure the screen mesh
                const screen = new THREE.Mesh(geometry, material);
                if (laptop.rotation_order ) {
                    screen.rotation.order = laptop.rotation_order;
                }
                screen.rotation.set(...laptop.rotation);
                screen.position.set(...laptop.position);

                if (laptop.screen) {
                    // remove previous screen
                    scene.remove(laptop.screen);
                }

                // Add the screen to the scene
                scene.add(screen);
                laptop.screen = screen;

            } catch (terror) {
                console.log(terror);
            }
        };

        image.onerror = function() {
            // Reject the Promise if the image fails to load
            console.log("Failed to load image");
        };
    };
    for (const laptop of Laptops) {
        const girl = Girls[Math.floor(Math.random() * Girls.length)];
        seat(laptop, girl);
    }

}

function hidePravdaTV(Laptops) {
    for (const laptop of Laptops) {
        if (laptop.screen) {
            laptop.screen.visible = false;
        }
    }
}

function showLoading(backgroundColor = '#111', textColor = '#fff', text = 'Loading...') {
  hideLoading(); // remove any existing overlay

  const overlay = document.createElement('div');
  overlay.id = 'page-loading-overlay';
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    background: ${backgroundColor};
    color: ${textColor};
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 99999;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 1.25rem;
    text-align: center;
    padding: 1rem;
    pointer-events: auto;
  `;
  overlay.textContent = text;

  // Prefer body if available, otherwise html
  (document.body || document.documentElement).appendChild(overlay);

  // Prevent background scrolling
  document.documentElement.style.overflow = 'hidden';
}

function hideLoading() {
  const overlay = document.getElementById('page-loading-overlay');
  if (overlay) overlay.remove();
  document.documentElement.style.overflow = '';
}

export {ShabbatTV, PravdaTV, AngelTV, hidePravdaTV, showLoading, hideLoading}
