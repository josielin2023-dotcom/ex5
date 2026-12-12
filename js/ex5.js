
/* =========================================
   MY PIXEL WINAMP PLAYLIST
   Winamp 2.95 × Pixel Music Station
========================================= */

$(document).ready(function () {

    /* =====================================
       01. LOAD EXTERNAL HTML
    ===================================== */

    $("nav").load("nav.html");
    $("footer").load("footer.html");


    /* =====================================
       02. MOBILE MENU
    ===================================== */

    $(".menu").on("click", function () {

        var isExpanded = $(this).attr("aria-expanded") === "true";

        $(this).attr("aria-expanded", !isExpanded);

        $("nav").stop(true, true).slideToggle(200);

    });


    // Responsive Navigation

    function updateNavigation() {

        if (window.innerWidth > 768) {

            $("nav").show();

        } else {

            $("nav").hide();

            $(".menu").attr("aria-expanded", "false");

        }

    }

    $(window).on("resize", updateNavigation);

    updateNavigation();


    /* =====================================
       03. PLAYLIST VARIABLES
    ===================================== */

    var playlistContainer = $("#playlistGrid");

    var currentCategory = "all";

    var currentRequest = null;


    /* =====================================
       04. LOAD JSON PLAYLIST
    ===================================== */

    function getcon(filename, type) {

        currentCategory = type;

        // Cancel previous request to prevent old data
        // from overwriting the latest category.

        if (currentRequest) {
            currentRequest.abort();
        }

        playlistContainer.empty();

        playlistContainer.append(
            $("<div>")
                .addClass("loading")
                .text("▶ LOADING PLAYLIST...")
        );


        currentRequest = $.ajax({

            url: filename,

            type: "GET",

            dataType: "json",

            cache: true,

            success: function (data) {

                playlistContainer.empty();

                if (!Array.isArray(data)) {

                    playlistContainer.append(
                        $("<div>")
                            .addClass("empty")
                            .text("PLAYLIST DATA FORMAT ERROR.")
                    );

                    return;
                }


                var songCount = 0;


                // Filter songs by category

                $.each(data, function (index, song) {

                    if (
                        type !== "all" &&
                        song.type !== type
                    ) {
                        return;
                    }


                    songCount++;


                    /* Create Song Card */

                    var card = $("<div>")

                        .addClass("card")

                        .attr("data-yt", song.youtubeId || "")

                        .attr(
                            "data-title",
                            (song.title || "Unknown") +
                            " - " +
                            (song.artist || "Unknown")
                        )

                        .attr("role", "button")

                        .attr("tabindex", "0")

                        .attr("aria-label", "播放歌曲：" + (song.title || "Unknown"));


                    /* Song Image */

                    var imgBox = $("<div>")
                        .addClass("imgbox");

                    var img = $("<img>")

                        .attr(
                            "src",
                            song.image || "images/logo.png"
                        )

                        .attr(
                            "alt",
                            (song.title || "Song") + " 像素插畫"
                        )

                        .attr("loading", "lazy");

                    img.on("error", function () {

                        $(this)
                            .off("error")
                            .attr("src", "images/LOGO.png");

                    });


                    imgBox.append(img);


                    /* Song Title */

                    var title = $("<h3>")

                        .text("▶ " + (song.title || "Unknown Song"));


                    /* Song Artist */

                    var artist = $("<span>")

                        .text(
                            (song.artist || "Unknown Artist") +
                            " (" +
                            (song.year || "N/A") +
                            ")"
                        );


                    /* Song Story */

                    var story = $("<span>")

                        .addClass("song-story")

                        .text(
                            song.story || "A song with a special memory."
                        );


                    /* Assemble Card */

                    card.append(imgBox);

                    card.append(title);

                    card.append(artist);

                    card.append(story);


                    playlistContainer.append(card);

                });


                /* Empty State */

                if (songCount === 0) {

                    playlistContainer.append(

                        $("<div>")

                            .addClass("empty")

                            .text("NO SONGS FOUND IN THIS CATEGORY.")

                    );

                }

            },


            error: function (xhr, status) {

                if (status === "abort") {
                    return;
                }

                playlistContainer.empty();

                playlistContainer.append(

                    $("<div>")

                        .addClass("empty")

                        .text(
                            "ERROR LOADING PLAYLIST. PLEASE TRY AGAIN."
                        )

                );

                console.error(
                    "Playlist loading error:",
                    status,
                    xhr.status
                );

            },


            complete: function () {

                currentRequest = null;

            }

        });

    }


    /* =====================================
       05. CATEGORY SWITCHING
    ===================================== */

    $(".list").on("click", function () {

        var category = $(this).data("file");

        // Update active category button

        $(".list")

            .removeClass("active ch_bg")

            .attr("aria-pressed", "false");


        $(this)

            .addClass("active ch_bg")

            .attr("aria-pressed", "true");


        // Load selected category

        getcon("js/list.json", category);

    });


    // Initial Playlist

    $(".list").first().trigger("click");


    /* =====================================
       06. YOUTUBE PLAYER
    ===================================== */

    function playSong(ytId, songTitle, card) {

        if (!ytId) {

            $("#winamp-marquee").text(
                "⚠ 此歌曲尚未設定 YouTube 影片 ID"
            );

            return;

        }


        // Accept normal YouTube video IDs only

        if (!/^[a-zA-Z0-9_-]{11}$/.test(String(ytId))) {

            $("#winamp-marquee").text(
                "⚠ YouTube 影片 ID 格式錯誤"
            );

            return;

        }


        // Update playing card

        $(".card").removeClass("playing");

        card.addClass("playing");


        // Update YouTube Embed

        var embedURL =
            "https://www.youtube-nocookie.com/embed/" +
            encodeURIComponent(ytId) +
            "?autoplay=1&rel=0";


        $("#ytPlayer").attr("src", embedURL);


        // Update LED Marquee

        $("#winamp-marquee").text(
            "♪ NOW PLAYING : " + songTitle
        );

    }


    /* =====================================
       07. CLICK SONG CARD
    ===================================== */

    $(document).on("click", ".card", function () {

        var ytId = $(this).attr("data-yt");

        var songTitle = $(this).attr("data-title");

        playSong(ytId, songTitle, $(this));

    });


    // Keyboard Support

    $(document).on("keydown", ".card", function (event) {

        if (
            event.key === "Enter" ||
            event.key === " "
        ) {

            event.preventDefault();

            $(this).trigger("click");

        }

    });


    
    /* =====================================
       09. INITIAL STATUS
    ===================================== */

    console.log(
        "%c MY PIXEL WINAMP PLAYLIST ",
        "background:#000080;color:#00ff00;font-size:16px;font-weight:bold;padding:8px;"
    );

    console.log(
        "WINAMP 2.95 - PIXEL MUSIC STATION READY."
    );

});
