from pipeline.commons import ImageRecord, classify, html_to_text

THUMB = "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/960px-X.jpg"


def info(**meta: str) -> dict:
    return {
        "thumburl": THUMB,
        "thumbwidth": 960,
        "thumbheight": 640,
        "descriptionurl": "https://commons.wikimedia.org/wiki/File:X.jpg",
        "extmetadata": {k: {"value": v} for k, v in meta.items()},
    }


def test_public_domain_is_kept_and_credited() -> None:
    r = classify(info(License="pd", LicenseShortName="Public domain"), "File:X.jpg", "t")
    assert isinstance(r, ImageRecord)
    assert r.public_domain and not r.share_alike
    assert r.creator == "Unknown author"  # never blank in a caption


def test_cc_by_sa_is_kept_with_attribution_and_share_alike() -> None:
    r = classify(
        info(
            License="cc-by-sa-4.0",
            LicenseShortName="CC BY-SA 4.0",
            LicenseUrl="https://creativecommons.org/licenses/by-sa/4.0",
            Artist='<a href="//commons.wikimedia.org/wiki/User:Ann">Ann &amp; Bo</a>',
        ),
        "File:X.jpg",
        "t",
    )
    assert isinstance(r, ImageRecord)
    assert r.share_alike and r.attribution_required
    assert r.creator == "Ann & Bo"  # HTML stripped, entities decoded
    assert r.licence_url == "https://creativecommons.org/licenses/by-sa/4.0"


def test_ported_cc_versions_are_accepted() -> None:
    r = classify(
        info(
            License="cc-by-2.0-de",
            LicenseShortName="CC BY 2.0 de",
            LicenseUrl="https://creativecommons.org/licenses/by/2.0/de",
            Artist="Someone",
        ),
        "File:X.jpg",
        "t",
    )
    assert isinstance(r, ImageRecord)


def test_unacceptable_or_incomplete_licences_are_rejected_with_a_reason() -> None:
    nc = classify(info(License="cc-by-nc-2.0", LicenseShortName="CC BY-NC 2.0"), "F", "t")
    assert isinstance(nc, str) and "not accepted" in nc
    gfdl = classify(info(License="gfdl", LicenseShortName="GFDL"), "F", "t")
    assert isinstance(gfdl, str)
    no_author = classify(
        info(License="cc-by-4.0", LicenseShortName="CC BY 4.0", LicenseUrl="https://x"), "F", "t"
    )
    assert no_author == "CC licence without a named creator to attribute"
    no_url = classify(info(License="cc-by-4.0", LicenseShortName="CC BY 4.0", Artist="A"), "F", "t")
    assert no_url == "CC licence without a licence URL"
    assert classify(info(), "F", "t") == "no licence metadata"


def test_only_wikimedia_thumbnails_are_used() -> None:
    bad = info(License="pd", LicenseShortName="Public domain")
    bad["thumburl"] = "https://example.com/x.jpg"
    assert classify(bad, "F", "t") == "no Wikimedia thumbnail URL"


def test_html_to_text_strips_markup_and_limits_length() -> None:
    assert html_to_text("<b>Bold</b>&nbsp;and <i>more</i>") == "Bold and more"
    assert html_to_text("<script>alert(1)</script>ok") == "alert(1) ok"
    assert len(html_to_text("x" * 1000)) <= 301


def test_new_thumb_host_is_accepted_and_tracking_is_removed() -> None:
    i = info(License="pd", LicenseShortName="Public domain")
    i["thumburl"] = (
        "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/960px-X.jpg?utm_source=x"
    )
    r = classify(i, "F", "t")
    assert isinstance(r, ImageRecord)
    assert r.thumb_url.endswith("960px-X.jpg")
