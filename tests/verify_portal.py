#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
koreansumilim.github.io 루트 포털 — 로컬 Playwright 검증
  · 93개 카드 전체 검색·필터 누락 검증
  · 상단 축약 소개(접힘·펼침) + 실시간 검색 + 언어/카테고리 칩 + 모바일 첫 화면
실행 (프로젝트 루트 기준):
    python3 tests/verify_portal.py
"""
import functools
import json
import os
import re
import socket
import threading
import time
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
REPORT_PATH = os.path.join(HERE, "report.json")
DEPLOY_ROOT = "https://koreansumilim.github.io/"
NEW_TOOL_URL = "https://koreansumilim.github.io/baby-food-cube-tracker/"
FOCUS_URL = "https://koreansumilim.github.io/focus-sleep-timer/"
SEOULTAP_URL = "https://koreansumilim.github.io/seoul-transit-card-calc/"
YOUTH_URL = "https://koreansumilim.github.io/youth-benefit-finder/"
CUBESHELF_URL = "https://koreansumilim.github.io/baby-food-cube-tracker-en/"
PAYOFF_URL = "https://koreansumilim.github.io/mortgage-payoff-calc/"
PENSION_URL = "https://koreansumilim.github.io/pension-savings-calc/"
VERSE_KR_URL = "https://koreansumilim.github.io/daily-verse-kr/"
VERSE_EN_URL = "https://koreansumilim.github.io/daily-verse-en/"
SAJU_URL = "https://koreansumilim.github.io/saju-2027/"
CARTAX_URL = "https://koreansumilim.github.io/car-tax-installment-calc/"
FBA_URL = "https://koreansumilim.github.io/amazon-fba-fee-calc/"
SOUND_URL = "https://koreansumilim.github.io/korean-sound-lab/"
DEBT_URL = "https://koreansumilim.github.io/debt-payoff-strategy-calc/"
VATNOTE_URL = "https://koreansumilim.github.io/simplified-vat-calc/"
GSTVAT_URL = "https://koreansumilim.github.io/gst-vat-calc/"
WITHHOLDING_URL = "https://koreansumilim.github.io/withholding-2027/"
ELECTRIC_URL = "https://koreansumilim.github.io/electricity-trap/"
GIFT_URL = "https://koreansumilim.github.io/gyeongjosa-calc/"
SPLIT_URL = "https://koreansumilim.github.io/tip-split-calc/"
MIROKU_URL = "https://koreansumilim.github.io/jeongmirok-jp/"
ZH_URL = "https://koreansumilim.github.io/jeongmirok-zh/"
HARU_URL = "https://koreansumilim.github.io/haru/"
JACHI_URL = "https://koreansumilim.github.io/jachi/"
MVNO_URL = "https://koreansumilim.github.io/mvno-saving-calc/"
DEPOSIT_URL = "https://koreansumilim.github.io/rental-deposit-return-calc/"
MARGINCART_URL = "https://koreansumilim.github.io/shopify-profit-calc/"
EVCOMPASS_URL = "https://koreansumilim.github.io/solar-battery-ev-calc/"
SUBSCRIBE_URL = "https://koreansumilim.github.io/subscription-audit-calc/"
SAASBENCH_URL = "https://koreansumilim.github.io/saas-metrics-calc/"
SUMTEUM_URL = "https://koreansumilim.github.io/anxiety-selfcare/"
EBAY_URL = "https://koreansumilim.github.io/ebay-fee-profit-calc/"
RENT_URL = "https://koreansumilim.github.io/rent-vs-jeonse-calc/"
MILEAGE_URL = "https://koreansumilim.github.io/car-insurance-rebate-calc/"
ISA_URL = "https://koreansumilim.github.io/isa-tax-saving-calc/"
DRIVELEDGER_URL = "https://koreansumilim.github.io/auto-loan-calc/"
CHENGYAK_URL = "https://koreansumilim.github.io/housing-subscription-score-calc/"
COMPOUNDSEED_URL = "https://koreansumilim.github.io/dca-compound-calc/"
ACADEMY_URL = "https://koreansumilim.github.io/academy-notice/"
CAFE_URL = "https://koreansumilim.github.io/cafe-cost-calc/"
PET_URL = "https://koreansumilim.github.io/pet-shop-cost-calc/"
KR_URL = "https://koreansumilim.github.io/kr-market-margin-calc/"
STAYMARGIN_URL = "https://koreansumilim.github.io/airbnb-profit-calc/"
ANNUAL_URL = "https://koreansumilim.github.io/annual-leave-calc/"
BROKER_URL = "https://koreansumilim.github.io/brokerage-fee-calc/"
INTEREST_URL = "https://koreansumilim.github.io/deposit-interest-calc/"
QRUTM_URL = "https://koreansumilim.github.io/qr-utm-maker/"
PARTTIME_URL = "https://koreansumilim.github.io/parttime-employer-cost/"
SEOLLAL_URL = "https://koreansumilim.github.io/seollal-greeting-2027/"
HOLIDAY_URL = "https://koreansumilim.github.io/holiday-planner-2027/"
WORDCHECK_URL = "https://koreansumilim.github.io/seller-word-check/"
NATIONAL_PENSION_URL = "https://koreansumilim.github.io/national-pension-calc/"
SALARY_URL = "https://koreansumilim.github.io/salary-calc-2027/"
FUEL_URL = "https://koreansumilim.github.io/fuel-cost-calc/"
IMAGERESIZE_URL = "https://koreansumilim.github.io/image-resize-local/"
TEXTCOUNTER_URL = "https://koreansumilim.github.io/text-counter/"
PARCEL_URL = "https://koreansumilim.github.io/parcel-size-calc/"
UNITPYEONG_URL = "https://koreansumilim.github.io/unit-pyeong-calc/"
DDAY_URL = "https://koreansumilim.github.io/dday-calc/"
BMI_URL = "https://koreansumilim.github.io/bmi-calorie-calc/"
PASSWORD_URL = "https://koreansumilim.github.io/password-generator/"
PERCENT_URL = "https://koreansumilim.github.io/percent-discount-calc/"
CONTRAST_URL = "https://koreansumilim.github.io/color-contrast-calc/"
PICKER_URL = "https://koreansumilim.github.io/random-picker/"
JSONFMT_URL = "https://koreansumilim.github.io/json-formatter/"
CUSTOMS_URL = "https://koreansumilim.github.io/customs-duty-calc/"
MARKDOWN_URL = "https://koreansumilim.github.io/markdown-editor/"
WORLD_TIME_URL = "https://koreansumilim.github.io/world-time-calc/"
WEDDING_URL = "https://koreansumilim.github.io/wedding-budget-calc/"
AMZPULL_URL = "https://koreansumilim.github.io/amzpull/"

BUNDLED_LIBS = "/workspace/.local/chromium-deps/root/usr/lib/x86_64-linux-gnu"
if os.path.isdir(BUNDLED_LIBS):
    cur = os.environ.get("LD_LIBRARY_PATH", "")
    if BUNDLED_LIBS not in cur:
        os.environ["LD_LIBRARY_PATH"] = BUNDLED_LIBS + (":" + cur if cur else "")

from playwright.sync_api import sync_playwright  # noqa: E402

results = []
metrics = {}


def check(cid, name, cond, detail=""):
    ok = bool(cond)
    results.append({"id": cid, "name": name, "ok": ok, "detail": str(detail)[:500]})
    print(f"[{'PASS' if ok else 'FAIL'}] {cid} — {name}" + (f" :: {detail}" if detail else ""))
    return ok


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close(); return port


def start_server():
    port = free_port()
    httpd = ThreadingHTTPServer(("127.0.0.1", port), functools.partial(QuietHandler, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{port}"


class Tracker:
    def __init__(self, base):
        self.base = base
        self.console_errors = []
        self.page_errors = []
        self.failed_requests = []
        self.external_requests = []
        self.requests = []

    def attach(self, page, label=""):
        page.on("console", lambda m: self.console_errors.append(f"{label}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: self.page_errors.append(f"{label}: {e}"))
        page.on("requestfailed", lambda r: self.failed_requests.append(f"{label}: {r.url} ({r.failure})"))

        def on_req(r):
            url = r.url
            self.requests.append(url)
            if not (url.startswith(self.base) or url.startswith("data:") or url.startswith("blob:")):
                (self.external_requests.append(f"{label}: {url}") if ("goatcounter" not in url and "gc.zgo.at" not in url) else None)
        page.on("request", on_req)


def visible_titles(pg):
    return [t.strip() for t in pg.locator("#cardGrid .tool-card:not(.is-hidden) h3").all_inner_texts()]


def visible_hrefs(pg):
    return pg.eval_on_selector_all("#cardGrid .tool-card:not(.is-hidden)", "els => els.map(e => e.getAttribute('href'))")


def status_text(pg):
    return pg.locator("#finderStatus").inner_text().strip()


def main():
    httpd, base = start_server()
    tracker = Tracker(base)
    try:
        # static files / sitemap
        try:
            with urllib.request.urlopen(base + "/", timeout=10) as r:
                index_bytes = r.read()
            check("http_index", "로컬 index.html HTTP 200", r.status == 200 and len(index_bytes) > 10000, len(index_bytes))
        except Exception as e:
            check("http_index", "로컬 index.html HTTP 200", False, str(e))
            raise
        sitemap = urllib.request.urlopen(base + "/sitemap.xml", timeout=10).read().decode()
        locs = re.findall(r"<loc>(.*?)</loc>", sitemap)
        check("sitemap_new", "sitemap.xml에 baby-food-cube-tracker·baby-food-cube-tracker-en·focus-sleep-timer·seoul-transit-card-calc·youth-benefit-finder·mortgage-payoff-calc·pension-savings-calc·saju-2027 추가(lastmod 2026-12-24)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2026-12-24</lastmod>", sitemap) is not None for u in (NEW_TOOL_URL, CUBESHELF_URL, FOCUS_URL, SEOULTAP_URL, YOUTH_URL, PAYOFF_URL, PENSION_URL, SAJU_URL)))
        check("sitemap_new_1225", "sitemap.xml에 car-tax-installment-calc·amazon-fba-fee-calc 추가(lastmod 2026-12-25)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2026-12-25</lastmod>", sitemap) is not None for u in (CARTAX_URL, FBA_URL, SOUND_URL)))
        check("sitemap_new_1226", "sitemap.xml에 debt-payoff-strategy-calc·simplified-vat-calc·gst-vat-calc 추가(lastmod 2026-12-26)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2026-12-26</lastmod>", sitemap) is not None for u in (DEBT_URL, VATNOTE_URL, GSTVAT_URL)))
        check("sitemap_new_1226_wh", "sitemap.xml에 withholding-2027 추가(lastmod 2026-12-26)",
              re.search(rf"<loc>{re.escape(WITHHOLDING_URL)}</loc>\s*<lastmod>2026-12-26</lastmod>", sitemap) is not None)
        check("sitemap_new_1227", "sitemap.xml에 electricity-trap·gyeongjosa-calc·tip-split-calc 추가(lastmod 2026-12-27)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2026-12-27</lastmod>", sitemap) is not None for u in (ELECTRIC_URL, GIFT_URL, SPLIT_URL)))
        check("sitemap_new_1227_jp", "sitemap.xml에 jeongmirok-jp 추가(lastmod 2026-12-27)",
              re.search(rf"<loc>{re.escape(MIROKU_URL)}</loc>\s*<lastmod>2026-12-27</lastmod>", sitemap) is not None)
        check("sitemap_new_1227_zh", "sitemap.xml에 jeongmirok-zh 추가(lastmod 2026-12-27)",
              re.search(rf"<loc>{re.escape(ZH_URL)}</loc>\s*<lastmod>2026-12-27</lastmod>", sitemap) is not None)
        check("sitemap_new_1228_haru", "sitemap.xml에 haru(하루시스템 베타) 추가(lastmod 2026-12-28)",
              re.search(rf"<loc>{re.escape(HARU_URL)}</loc>\s*<lastmod>2026-12-28</lastmod>", sitemap) is not None)
        check("sitemap_new_1229_jachi", "sitemap.xml에 jachi(첫 자취생 시스템 베타) 추가(lastmod 2026-12-29)",
              re.search(rf"<loc>{re.escape(JACHI_URL)}</loc>\s*<lastmod>2026-12-29</lastmod>", sitemap) is not None)
        check("sitemap_new_1228_3", "sitemap.xml에 mvno-saving-calc·rental-deposit-return-calc·shopify-profit-calc 추가(lastmod 2026-12-28)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2026-12-28</lastmod>", sitemap) is not None for u in (MVNO_URL, DEPOSIT_URL, MARGINCART_URL)))
        check("sitemap_new_1229_3", "sitemap.xml에 solar-battery-ev-calc·subscription-audit-calc·saas-metrics-calc 추가(lastmod 2026-12-29)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2026-12-29</lastmod>", sitemap) is not None for u in (EVCOMPASS_URL, SUBSCRIBE_URL, SAASBENCH_URL)))
        check("sitemap_new_1229_sumteum", "sitemap.xml에 anxiety-selfcare(숨틈) 추가(lastmod 2026-12-29 · monthly · 0.9)",
              re.search(rf"<loc>{re.escape(SUMTEUM_URL)}</loc>\s*<lastmod>2026-12-29</lastmod>", sitemap) is not None and SUMTEUM_URL in locs)
        check("sitemap_new_1230", "sitemap.xml에 ebay-fee-profit-calc(BidMargin)·rent-vs-jeonse-calc(전월세 저울) 추가(lastmod 2026-12-30)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2026-12-30</lastmod>", sitemap) is not None for u in (EBAY_URL, RENT_URL)))
        check("sitemap_new_1230_3", "sitemap.xml에 car-insurance-rebate-calc(마일리지환급표)·isa-tax-saving-calc(ISA절세노트)·auto-loan-calc(DriveLedger) 추가(lastmod 2026-12-30)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2026-12-30</lastmod>", sitemap) is not None for u in (MILEAGE_URL, ISA_URL, DRIVELEDGER_URL)))
        check("sitemap_new_1231", "sitemap.xml에 housing-subscription-score-calc(청약나침반)·dca-compound-calc(CompoundSeed) 추가(lastmod 2026-12-31)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2026-12-31</lastmod>", sitemap) is not None for u in (CHENGYAK_URL, COMPOUNDSEED_URL)))
        check("sitemap_new_1231_team3", "sitemap.xml에 academy-notice(학원 안내문 생성기)·cafe-cost-calc(카페 원가계산기) 추가(lastmod 2026-12-31)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2026-12-31</lastmod>", sitemap) is not None for u in (ACADEMY_URL, CAFE_URL)))
        check("sitemap_new_2027_0101", "sitemap.xml에 pet-shop-cost-calc(멍냥 요금 계산기)·kr-market-margin-calc(마진 한눈) 추가(lastmod 2027-01-01)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2027-01-01</lastmod>", sitemap) is not None for u in (PET_URL, KR_URL)))
        check("sitemap_new_2027_0101_en", "sitemap.xml에 airbnb-profit-calc(StayMargin) 추가(lastmod 2027-01-01)",
              re.search(rf"<loc>{re.escape(STAYMARGIN_URL)}</loc>\s*<lastmod>2027-01-01</lastmod>", sitemap) is not None)
        check("sitemap_new_2027_0101_annual", "sitemap.xml에 annual-leave-calc(연차 발생 계산기)·amzpull(AmzPull 랜딩) 추가(lastmod 2027-01-01)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2027-01-01</lastmod>", sitemap) is not None for u in (ANNUAL_URL, AMZPULL_URL)))
        check("sitemap_new_2027_0101_team3_3", "sitemap.xml에 brokerage-fee-calc(부동산 중개보수 계산기)·deposit-interest-calc(예금·적금 세후 이자 계산기)·qr-utm-maker(QR 코드 생성기·UTM 링크 메이커) 추가(lastmod 2027-01-01)",
              all(re.search(rf"<loc>{re.escape(u)}</loc>\s*<lastmod>2027-01-01</lastmod>", sitemap) is not None for u in (BROKER_URL, INTEREST_URL, QRUTM_URL)))
        check("sitemap_new_2027_0102_team3", "sitemap.xml에 parttime-employer-cost(알바 인건비 계산기) 추가(lastmod 2027-01-02)",
              re.search(rf"<loc>{re.escape(PARTTIME_URL)}</loc>\s*<lastmod>2027-01-02</lastmod>", sitemap) is not None)
        check("sitemap_new_2027_0102_seollal", "sitemap.xml에 seollal-greeting-2027(설날 인사말 문구 만들기) 추가(lastmod 2027-01-02)",
              re.search(rf"<loc>{re.escape(SEOLLAL_URL)}</loc>\s*<lastmod>2027-01-02</lastmod>", sitemap) is not None)
        check("sitemap_new_2027_0102_holiday", "sitemap.xml에 holiday-planner-2027(2027 공휴일·황금연휴 플래너) 추가(lastmod 2027-01-02)",
              re.search(rf"<loc>{re.escape(HOLIDAY_URL)}</loc>\s*<lastmod>2027-01-02</lastmod>", sitemap) is not None)
        check("sitemap_new_2027_0102_wordcheck", "sitemap.xml에 seller-word-check(셀러 상세페이지 금지어·과대광고 검사기) 추가(lastmod 2027-01-02)",
              re.search(rf"<loc>{re.escape(WORDCHECK_URL)}</loc>\s*<lastmod>2027-01-02</lastmod>", sitemap) is not None)
        for _slug, _url in (("national-pension-calc", NATIONAL_PENSION_URL), ("salary-calc-2027", SALARY_URL), ("fuel-cost-calc", FUEL_URL),
                            ("image-resize-local", IMAGERESIZE_URL), ("text-counter", TEXTCOUNTER_URL), ("parcel-size-calc", PARCEL_URL)):
            check("sitemap_new_2027_0102_" + _slug, "sitemap.xml에 " + _slug + " 추가(lastmod 2027-01-02)",
                  re.search(rf"<loc>{re.escape(_url)}</loc>\s*<lastmod>2027-01-02</lastmod>", sitemap) is not None)
        for _slug, _url in (("unit-pyeong-calc", UNITPYEONG_URL), ("dday-calc", DDAY_URL), ("bmi-calorie-calc", BMI_URL),
                            ("password-generator", PASSWORD_URL), ("percent-discount-calc", PERCENT_URL),
                            ("color-contrast-calc", CONTRAST_URL), ("random-picker", PICKER_URL),
                            ("json-formatter", JSONFMT_URL), ("customs-duty-calc", CUSTOMS_URL),
                            ("markdown-editor", MARKDOWN_URL), ("world-time-calc", WORLD_TIME_URL),
                            ("wedding-budget-calc", WEDDING_URL)):
            check("sitemap_new_2027_0102_" + _slug, "sitemap.xml에 " + _slug + " 추가(lastmod 2027-01-02)",
                  re.search(rf"<loc>{re.escape(_url)}</loc>\s*<lastmod>2027-01-02</lastmod>", sitemap) is not None)
        check("sitemap_hourly_lastmod_2027_0102", "sitemap.xml hourly-wage-calc lastmod 2027-01-02(고용보험 1.0% 확정 반영)",
              re.search(r"<loc>https://koreansumilim\.github\.io/hourly-wage-calc/</loc>\s*<lastmod>2027-01-02</lastmod>", sitemap) is not None)
        check("sitemap_count", "sitemap.xml URL 97개(루트 + 웹툴 93종 + 베타 2종 + AmzPull 랜딩)", len(locs) == 97 and len(set(locs)) == 97, len(locs))
        check("sitemap_root_lastmod", "루트 lastmod 2027-01-02", re.search(r"<loc>https://koreansumilim\.github\.io/</loc>\s*<lastmod>2027-01-02</lastmod>", sitemap) is not None)

        with sync_playwright() as p:
            browser = p.chromium.launch()

            # ===================== Mobile =====================
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR")
            pg = ctx.new_page()
            tracker.attach(pg, "mobile")
            pg.goto(base + "/", wait_until="networkidle")

            # ---- head / meta ----
            head = pg.evaluate("document.head.innerHTML")
            title = pg.title()
            desc = pg.locator('meta[name="description"]').get_attribute("content") or ""
            ogdesc = pg.locator('meta[property="og:description"]').get_attribute("content") or ""
            kw = pg.locator('meta[name="keywords"]').get_attribute("content") or ""
            check("title", "title: 이유식 큐브·한입큐브·하루숨·SeoulTap·청년혜택레이더·CubeShelf·PayoffNote·연금나침반·정미록(2027 사주) ·丁未録(2027 四柱推命 日本語版)·丁未录(2027 四柱八字 简体中文版)·마일리지환급표·ISA절세노트·DriveLedger 포함 · 종전 종수 문자열 제거", "이유식 큐브" in title and "한입큐브" in title and "하루숨" in title and "SeoulTap" in title and "청년혜택레이더" in title and "CubeShelf" in title and "PayoffNote" in title and "연금나침반" in title and "정미록" in title and "사주" in title and "차세아낀표" in title and "FBALedger" in title and "Korean Sound Lab" in title and "빚 탈출 수첩" in title and "간이부가세 노트" in title and "TaxTally" in title and "수령액노트" in title and "누진레이더" in title and "경조사비 나침반" in title and "SplitNote" in title and "丁未録" in title and "丁未录" in title and "요금줄임표" in title and "보증금지킴표" in title and "MarginCart" in title and "마일리지환급표" in title and "ISA절세노트" in title and "DriveLedger" in title and "청약나침반" in title and "CompoundSeed" in title and all(x not in title for x in ["27종", "29종", "30종", "31종", "32종", "33종"]))
            check("meta_desc_51", "description: 이유식/한입큐브 + 하루숨·SeoulTap + 청년혜택레이더 + CubeShelf + PayoffNote + 연금나침반 + 정미록(사주) + 차세아낀표 + FBALedger + Korean Sound Lab + 빚 탈출 수첩 + 간이부가세 노트 + TaxTally + 수령액노트 + 누진레이더 + 경조사비 나침반 + SplitNote + 丁未録(日本語版) + 丁未录(简体中文版) + 요금줄임표 + 보증금지킴표 + MarginCart + BidMargin + 전월세 저울 + 마일리지환급표 + ISA절세노트 + DriveLedger + 청약나침반 + CompoundSeed + 멍냥 요금 계산기 + 마진 한눈 + StayMargin + 연차 발생 계산기 + 부동산 중개보수 계산기 + 예금·적금 세후 이자 계산기 + QR 코드 생성기 + 알바 인건비 계산기 + 설날 인사말 문구 만들기 + 2027 공휴일·황금연휴 플래너 + 셀러 상세페이지 금지어·과대광고 검사기 + 93종",
                  all(k in desc for k in ["한입큐브", "하루숨", "SeoulTap", "청년혜택레이더", "CubeShelf", "PayoffNote", "연금나침반", "정미록", "차세아낀표", "FBALedger", "Korean Sound Lab", "빚 탈출 수첩", "간이부가세 노트", "TaxTally", "수령액노트", "누진레이더", "경조사비 나침반", "SplitNote", "丁未録", "丁未录", "요금줄임표", "보증금지킴표", "MarginCart", "전비나침반", "구독다이어트", "MetricBench", "BidMargin", "전월세 저울", "마일리지환급표", "ISA절세노트", "DriveLedger", "청약나침반", "CompoundSeed", "학원 안내문", "카페 원가계산기", "한잔 셈", "멍냥 요금 계산기", "마진 한눈", "StayMargin", "연차 발생 계산기", "부동산 중개보수 계산기", "예금·적금 세후 이자 계산기", "QR 코드 생성기", "알바 인건비 계산기", "설날 인사말 문구 만들기", "2027 공휴일·황금연휴 플래너", "셀러 상세페이지 금지어·과대광고 검사기", "국민연금 수령나이", "연봉 실수령액", "주유비", "이미지 용량 줄이기", "글자 수", "택배 규격", "평수", "날짜 계산기", "BMI", "비밀번호 생성기", "할인율", "WCAG", "랜덤 뽑기", "JSON 포맷터", "관부가세", "마크다운", "세계 시간", "KnotLedger", "93종"]) and all(x not in desc for x in ["30종", "29종", "27종", "31종", "32종", "33종", "36종", "38종", "39종", "42종", "43종", "46종", "47종", "48종", "51종", "54종", "55종", "57종", "60종", "62종", "64종", "66종", "67종", "68종", "71종", "72종", "73종", "74종", "75종", "81종", "91종", "92종"]), desc[-90:])
            check("meta_keywords_new", "keywords: 이유식 큐브·한입큐브·하루숨·SeoulTap·청년혜택레이더·CubeShelf + mortgage payoff·연금저축 세액공제·연금나침반 + 2027 사주·정미록 + 四柱推命 日本語版 丁未録 + 四柱八字 简体中文版 丁未录",
                  all(k in kw for k in ["이유식 큐브", "3일 알레르기 테스트", "한입큐브", "하루숨", "백색소음", "SeoulTap", "기후동행카드", "청년지원금", "청년미래적금", "청년혜택레이더", "CubeShelf", "baby food cube tracker", "freezer inventory tracker", "mortgage payoff calculator", "연금저축 세액공제 계산기", "ISA 만기 전환 추가한도", "연금나침반", "2027 사주", "신년운세", "정미록", "자동차세 연납", "차세아낀표", "amazon fba fee calculator", "FBALedger", "Korean Sound Lab", "된소리", "Korean pronunciation quiz", "대출 상환 전략 계산기", "빚 탈출 수첩", "간이과세 부가세 계산기", "간이부가세 노트", "gst calculator", "vat calculator", "TaxTally", "3.3% 계산기", "2.2% 원천징수", "수령액노트", "전기요금 계산기", "누진세 계산기", "누진레이더", "축의금 계산기", "조의금 계산기", "경조사비 나침반", "tip calculator", "bill split calculator", "SplitNote", "四柱推命", "大運", "年運", "丁未録", "四柱八字", "八字排盘", "流年", "合盘", "丁未录", "요금줄임표", "알뜰폰 계산기", "통신비 절약 계산기", "보증금지킴표", "보증금 반환 지연이자 계산기", "임차권등기명령", "MarginCart", "shopify profit calculator", "break even roas calculator", "ebay fee calculator", "ebay profit calculator", "ebay final value fee", "promoted listings calculator", "BidMargin", "전월세 저울", "전세 vs 월세", "법정 전월세 전환율", "주택임대차보호법", "마일리지환급표", "자동차보험 마일리지 환급 계산기", "연환산 주행거리 계산", "삼성화재 마일리지", "ISA절세노트", "ISA 비과세 한도", "ISA 손익통산", "ISA 9.9% 분리과세", "ISA 일반계좌 비교", "DriveLedger", "auto loan calculator", "trade-in value calculator", "sales tax on car", "trade-in tax credit", "car loan amortization schedule", "청약 가점 계산기", "청약나침반", "무주택기간 점수", "배우자 청약통장 합산", "dca calculator", "compound interest calculator", "CompoundSeed", "학원 안내문 생성기", "학부모 안내문", "교습비 환불 기준", "카페 원가계산기", "한잔 셈", "손익분기 잔 수", "멍냥 요금 계산기", "애견미용 요금 계산기", "펫호텔 요금 계산", "마진 한눈", "오픈마켓 마진 계산기", "스마트스토어 수수료", "ESM Plus 수수료", "손익분기 판매가", "StayMargin", "airbnb profit calculator", "airbnb host fee calculator", "에어비앤비 수익 계산기", "단기임대 수익 계산", "break-even occupancy", "연차 발생 계산기", "연차 계산기", "연차 소멸일", "회계연도 연차", "근로기준법 제60조", "연차 발생일", "부동산 중개보수 계산기", "중개보수 상한요율", "공인중개사법 별표 1", "복비 계산기", "예금 이자 계산기", "적금 이자 계산기", "세후 이자 계산기", "이자소득세 15.4%", "비과세종합저축", "상호금융 조합예탁금", "QR 코드 생성기", "UTM 링크", "UTM 파라미터", "utm_source", "인쇄용 QR SVG", "알바 인건비 계산기", "사장님 인건비 계산", "인건비 계산기", "주휴수당 계산기", "사업주 4대보험 계산", "2027 4대보험 사업주 부담", "퇴직금 적립 계산", "알바 총부담", "시간당 실질 인건비", "설날 인사말 문구 만들기", "설날 인사말", "새해 인사말", "설날 덕담", "세배 인사말", "명절 인사말", "2027 설날", "정미년 설날", "붉은 양의 해", "2027 공휴일", "2027 대체공휴일", "2027 황금연휴", "2027 연차", "황금연휴 플래너", "연차 배치", "2027 달력", "노동절 공휴일", "제헌절 공휴일", "2027 추석 연휴", "2027 설날 연휴", "연차 배분", "상세페이지 금지어", "금지어 검사기", "과대광고 검사", "표시광고법 금지어", "화장품 금지어", "건강기능식품 금지어", "지재권", "상표", "명품 스타일", "셀러 금지어", "대안 표현", "국민연금 수령나이", "조기노령연금", "연기연금", "2027 연봉 실수령액", "연봉 협상 비교", "실수령 반영률", "간이세액표", "주유비 계산기", "연비 계산기", "N빵 계산기", "전기차 충전비", "이미지 리사이즈", "이미지 용량 줄이기", "WebP 변환", "글자 수 세기", "바이트 계산기", "키워드 밀도", "택배 규격", "부피무게 계산", "GS25 반값택배", "해외 배송 부피무게", "평수 계산기", "평당 가격", "단위 변환", "날짜 계산기", "디데이", "영업일 계산", "만 나이 계산기", "체질량지수", "기초대사량", "TDEE", "비밀번호 생성기", "패스프레이즈", "할인율 계산", "중복 할인", "원가 역산", "색상 변환", "WCAG", "명암 대비", "돌림판", "룰렛", "팀 나누기", "JSON 포맷터", "JSON CSV 변환", "관부가세 계산기", "면세 한도", "마크다운 에디터", "마크다운 미리보기", "세계 시간", "세계 시계", "시차 계산기", "시차 변환기", "서머타임", "DST", "글로벌 회의 시간", "회의 시간 추천", "뉴욕 시간", "런던 시간", "KnotLedger", "결혼 예산 계산기", "웨딩 예산", "하객 1인당 비용", "cost per guest", "wedding budget calculator"]))
            check("meta_og_51", "og:description 93종 + 한입큐브 + 하루숨·SeoulTap + 청년혜택레이더 + CubeShelf + PayoffNote + 연금나침반 + 정미록 + Korean Sound Lab + 빚 탈출 수첩 + 간이부가세 노트 + TaxTally + 수령액노트 + 누진레이더 + 경조사비 나침반 + SplitNote + 丁未録 + 丁未录", all(k in ogdesc for k in ["93종", "BidMargin", "전월세 저울", "마일리지환급표", "ISA절세노트", "DriveLedger", "요금줄임표", "보증금지킴표", "MarginCart", "전비나침반", "구독다이어트", "MetricBench", "한입큐브", "하루숨", "SeoulTap", "청년혜택레이더", "CubeShelf", "PayoffNote", "연금나침반", "정미록", "차세아낀표", "FBALedger", "Korean Sound Lab", "빚 탈출 수첩", "간이부가세 노트", "TaxTally", "수령액노트", "누진레이더", "경조사비 나침반", "SplitNote", "丁未録", "丁未录", "청약나침반", "CompoundSeed", "학원 안내문", "카페 원가계산기", "한잔 셈", "멍냥 요금 계산기", "마진 한눈", "StayMargin", "연차 발생 계산기", "부동산 중개보수 계산기", "예금·적금 세후 이자 계산기", "QR 코드 생성기", "알바 인건비 계산기", "설날 인사말 문구 만들기", "2027 공휴일·황금연휴 플래너", "셀러 상세페이지 금지어·과대광고 검사기", "국민연금 수령나이·조기·연기 비교 계산기", "2027 연봉 실수령액·연봉 협상 비교 계산기", "주유비·연비·N빵 계산기", "이미지 용량 줄이기·리사이즈·WebP 변환기", "글자 수·바이트·단어 수 세기", "택배 규격·부피무게·운임 비교 계산기", "평수·㎡·만능 생활 단위 변환기", "날짜 계산기(D-Day·기념일·만 나이·영업일)", "BMI·기초대사량·권장 칼로리 계산기", "비밀번호 생성기·강도 검사기", "퍼센트·할인율·원가 역산 계산기", "색상 변환·WCAG 명암 대비 검사기", "랜덤 뽑기·돌림판 룰렛·팀 나누기", "JSON 포맷터·CSV 변환기", "해외직구 관부가세·총액 계산기", "마크다운 실시간 에디터·HTML 변환기", "세계 시간·해외 시차 변환기(글로벌 회의 시간 추천)", "미국 결혼 예산 계산기 KnotLedger(하객 1인당 비용·결제 타임라인)"]) and all(x not in ogdesc for x in ["30종", "31종", "32종", "33종", "36종", "38종", "39종", "42종", "43종", "46종", "47종", "48종", "51종", "54종", "55종", "57종", "60종", "62종", "64종", "66종", "67종", "68종", "71종", "72종", "73종", "74종", "75종", "81종", "91종", "92종"]))
            check("meta_canonical", "canonical = 루트", pg.locator('link[rel="canonical"]').get_attribute("href") == DEPLOY_ROOT)
            check("meta_verification", "네이버·구글 확인 메타 유지",
                  pg.locator('meta[name="naver-site-verification"]').get_attribute("content") == "3ba6002abb587b645de423248470829396ab0608"
                  and pg.locator('meta[name="google-site-verification"]').get_attribute("content") == "mgAqCzNkf-Hafx-MFRhesnmiX5JUXHTx2pTtI01GIb0")
            check("meta_robots", "robots index,follow · lang=ko", pg.get_attribute("html", "lang") == "ko"
                  and pg.locator('meta[name="robots"]').get_attribute("content") == "index, follow")

            # ---- JSON-LD ----
            ld = json.loads(pg.locator('script[type="application/ld+json"]').first.inner_text())
            has_part = ld.get("hasPart", [])
            check("jsonld_haspart", "JSON-LD hasPart 93개 + 한입큐브·하루숨·SeoulTap·청년혜택레이더·CubeShelf·PayoffNote·연금나침반·정미록·Korean Sound Lab·빚 탈출 수첩·간이부가세 노트·TaxTally·수령액노트·누진레이더·경조사비 나침반·SplitNote·丁未録·丁未录·요금줄임표·보증금지킴표·MarginCart URL 포함",
                  len(has_part) == 93 and all(any(h.get("url") == u for h in has_part) for u in (NEW_TOOL_URL, FOCUS_URL, SEOULTAP_URL, YOUTH_URL, CUBESHELF_URL, PAYOFF_URL, PENSION_URL, SAJU_URL, VERSE_KR_URL, VERSE_EN_URL, CARTAX_URL, FBA_URL, SOUND_URL, DEBT_URL, VATNOTE_URL, GSTVAT_URL, WITHHOLDING_URL, ELECTRIC_URL, GIFT_URL, SPLIT_URL, MIROKU_URL, ZH_URL, MVNO_URL, DEPOSIT_URL, MARGINCART_URL, EVCOMPASS_URL, SUBSCRIBE_URL, SAASBENCH_URL, SUMTEUM_URL, EBAY_URL, RENT_URL, MILEAGE_URL, ISA_URL, DRIVELEDGER_URL, CHENGYAK_URL, COMPOUNDSEED_URL, ACADEMY_URL, CAFE_URL, PET_URL, KR_URL, STAYMARGIN_URL, ANNUAL_URL, BROKER_URL, INTEREST_URL, QRUTM_URL, PARTTIME_URL, SEOLLAL_URL, HOLIDAY_URL, WORDCHECK_URL, NATIONAL_PENSION_URL, SALARY_URL, FUEL_URL, IMAGERESIZE_URL, TEXTCOUNTER_URL, PARCEL_URL, UNITPYEONG_URL, DDAY_URL, BMI_URL, PASSWORD_URL, PERCENT_URL, CONTRAST_URL, PICKER_URL, JSONFMT_URL, CUSTOMS_URL, MARKDOWN_URL, WORLD_TIME_URL, WEDDING_URL)), len(has_part))
            check("jsonld_desc", "JSON-LD 설명 93종 + 한입큐브·하루숨·SeoulTap·청년혜택레이더·CubeShelf·PayoffNote·연금나침반·정미록·Korean Sound Lab·빚 탈출 수첩·간이부가세 노트·TaxTally·수령액노트·누진레이더·경조사비 나침반·SplitNote·丁未録·丁未录", all(k in ld.get("description", "") for k in ["93종", "BidMargin", "전월세 저울", "마일리지환급표", "ISA절세노트", "DriveLedger", "한입큐브", "하루숨", "SeoulTap", "청년혜택레이더", "CubeShelf", "PayoffNote", "연금나침반", "정미록", "차세아낀표", "FBALedger", "Korean Sound Lab", "빚 탈출 수첩", "간이부가세 노트", "TaxTally", "수령액노트", "누진레이더", "경조사비 나침반", "SplitNote", "丁未録", "丁未录", "요금줄임표", "보증금지킴표", "MarginCart", "전비나침반", "구독다이어트", "MetricBench", "청약나침반", "CompoundSeed", "학원 안내문", "카페 원가계산기", "한잔 셈", "멍냥 요금 계산기", "마진 한눈", "StayMargin", "연차 발생 계산기", "부동산 중개보수 계산기", "예금·적금 세후 이자 계산기", "QR 코드 생성기", "알바 인건비 계산기", "설날 인사말 문구 만들기", "2027 공휴일·황금연휴 플래너", "셀러 상세페이지 금지어·과대광고 검사기", "국민연금 수령나이·조기 감액·연기 증액·손익분기 비교 계산기", "2027 연봉 실수령액·연봉 협상 비교(A vs B) 계산기", "주유비·연비·N빵·전기차 유지비 비교 계산기", "로컬 이미지 리사이즈·WebP 변환기", "글자 수·바이트·단어 수·키워드 밀도 카운터", "2027 우체국 개편·택배 5사·해외 부피무게 비교 계산기", "1평 = 3.3058㎡ 평수·㎡·평당 가격·길이·무게·온도·부피 만능 단위 변환기", "D-Day·기념일·만 나이·영업일 날짜 계산기", "BMI 6단계·기초대사량·권장 칼로리·탄단지·물 섭취량 계산기", "랜덤 비밀번호·패스프레이즈 생성기와 강도 검사기", "중복 할인·퍼센트·증감률·원가 역산·마진·부가세·단가 비교 계산기", "HEX·RGB·HSL·CMYK 색상 변환과 WCAG 명암 대비 검사기", "돌림판 룰렛·이름 추첨·팀 나누기·숫자 추첨·로또 6/45·주사위 랜덤 뽑기", "JSON 포맷터·검증기·압축·키 정렬·CSV 양방향 변환·Diff 도구", "2027년 전자상거래 통관 개편 반영 해외직구 관부가세·총액 계산기", "마크다운 실시간 에디터·HTML 변환기", "글로벌 회의 시간 TOP 3를 추천하는 세계 시간·해외 시차 변환기", "미국 결혼 예산 계산기 KnotLedger"]) and all(x not in ld.get("description", "") for x in ["30종", "31종", "32종", "33종", "36종", "38종", "39종", "42종", "43종", "46종", "47종", "48종", "51종", "54종", "55종", "57종", "60종", "62종", "64종", "66종", "67종", "68종", "71종", "72종", "73종", "74종", "75종", "81종", "91종", "92종"]))

            # ---- structure: 29 cards, all unique ----
            all_cards = pg.locator("#cardGrid .tool-card")
            check("card_count", "도구 카드 93개", all_cards.count() == 93, all_cards.count())
            hrefs = [a.get_attribute("href") for a in all_cards.all()]
            check("card_href_unique", "93개 카드 href 중복 없음 · 모두 절대 URL", len(set(hrefs)) == 93 and all(h.startswith(DEPLOY_ROOT) for h in hrefs))
            check("card_new_27th", "27번째 카드 = 한입보드(baby-food-cube-tracker) · t-pistachio · data-lang=ko · data-cat=baby",
                  hrefs[26] == NEW_TOOL_URL and "t-pistachio" in all_cards.nth(26).get_attribute("class")
                  and all_cards.nth(26).get_attribute("data-lang") == "ko" and all_cards.nth(26).get_attribute("data-cat") == "baby"
                  and "한입보드" in all_cards.nth(26).inner_text())
            check("card_new_29th", "28번째=하루숨(focus-sleep-timer · t-dusk · ko · baby) · 29번째=SeoulTap(seoul-transit-card-calc · t-transit · en · other)",
                  hrefs[27] == FOCUS_URL and "t-dusk" in all_cards.nth(27).get_attribute("class")
                  and all_cards.nth(27).get_attribute("data-lang") == "ko" and all_cards.nth(27).get_attribute("data-cat") == "baby"
                  and "하루숨" in all_cards.nth(27).inner_text()
                  and hrefs[28] == SEOULTAP_URL and "t-transit" in all_cards.nth(28).get_attribute("class")
                  and all_cards.nth(28).get_attribute("data-lang") == "en" and all_cards.nth(28).get_attribute("data-cat") == "other"
                  and "SeoulTap" in all_cards.nth(28).inner_text())
            check("card_new_30th", "30번째=청년혜택레이더(youth-benefit-finder · t-radar · ko · other)",
                  hrefs[29] == YOUTH_URL and "t-radar" in all_cards.nth(29).get_attribute("class")
                  and all_cards.nth(29).get_attribute("data-lang") == "ko" and all_cards.nth(29).get_attribute("data-cat") == "other"
                  and "청년혜택레이더" in all_cards.nth(29).inner_text())
            check("card_new_31st", "31번째=CubeShelf(baby-food-cube-tracker-en · t-shelf · en · baby)",
                  hrefs[30] == CUBESHELF_URL and "t-shelf" in all_cards.nth(30).get_attribute("class")
                  and all_cards.nth(30).get_attribute("data-lang") == "en" and all_cards.nth(30).get_attribute("data-cat") == "baby"
                  and "CubeShelf" in all_cards.nth(30).inner_text())
            check("card_new_32_33", "32번째=PayoffNote(mortgage-payoff-calc · t-ledger · en · housing) · 33번째=연금나침반(pension-savings-calc · t-compass · ko · tax)",
                  hrefs[31] == PAYOFF_URL and "t-ledger" in all_cards.nth(31).get_attribute("class")
                  and all_cards.nth(31).get_attribute("data-lang") == "en" and all_cards.nth(31).get_attribute("data-cat") == "housing"
                  and "PayoffNote" in all_cards.nth(31).inner_text()
                  and hrefs[32] == PENSION_URL and "t-compass" in all_cards.nth(32).get_attribute("class")
                  and all_cards.nth(32).get_attribute("data-lang") == "ko" and all_cards.nth(32).get_attribute("data-cat") == "tax"
                  and "연금나침반" in all_cards.nth(32).inner_text(), (hrefs[31], hrefs[32]))
            check("card_new_34_35", "35번째=오늘의 말씀 한 절(daily-verse-kr · t-verse · ko · other) · 36번째=Daily Grace Verse(daily-verse-en · t-grace · en · other)",
                  hrefs[34] == VERSE_KR_URL and "t-verse" in all_cards.nth(34).get_attribute("class")
                  and all_cards.nth(34).get_attribute("data-lang") == "ko" and all_cards.nth(34).get_attribute("data-cat") == "other"
                  and "오늘의 말씀 한 절" in all_cards.nth(34).inner_text()
                  and hrefs[35] == VERSE_EN_URL and "t-grace" in all_cards.nth(35).get_attribute("class")
                  and all_cards.nth(35).get_attribute("data-lang") == "en" and all_cards.nth(35).get_attribute("data-cat") == "other"
                  and "Daily Grace Verse" in all_cards.nth(35).inner_text(), (hrefs[34], hrefs[35]))
            check("card_new_37_38", "37번째=차세아낀표(car-tax-installment-calc · t-cartax · ko · tax) · 38번째=FBALedger(amazon-fba-fee-calc · t-fba · en · seller)",
                  hrefs[36] == CARTAX_URL and "t-cartax" in all_cards.nth(36).get_attribute("class")
                  and all_cards.nth(36).get_attribute("data-lang") == "ko" and all_cards.nth(36).get_attribute("data-cat") == "tax"
                  and "차세아낀표" in all_cards.nth(36).inner_text()
                  and hrefs[37] == FBA_URL and "t-fba" in all_cards.nth(37).get_attribute("class")
                  and all_cards.nth(37).get_attribute("data-lang") == "en" and all_cards.nth(37).get_attribute("data-cat") == "seller"
                  and "FBALedger" in all_cards.nth(37).inner_text(), (hrefs[36], hrefs[37]))
            check("card_new_34th", "34번째=정미록(saju-2027 · t-saju · ko · other)", hrefs[33] == SAJU_URL and "t-saju" in all_cards.nth(33).get_attribute("class")
                  and all_cards.nth(33).get_attribute("data-lang") == "ko" and all_cards.nth(33).get_attribute("data-cat") == "other"
                  and "정미록" in all_cards.nth(33).inner_text() and "2027" in all_cards.nth(33).inner_text(), hrefs[33])
            check("card_new_39th", "39번째=Korean Sound Lab(korean-sound-lab · t-sound · en · other)", hrefs[38] == SOUND_URL and "t-sound" in all_cards.nth(38).get_attribute("class")
                  and all_cards.nth(38).get_attribute("data-lang") == "en" and all_cards.nth(38).get_attribute("data-cat") == "other"
                  and "Korean Sound Lab" in all_cards.nth(38).inner_text() and "EN" in all_cards.nth(38).inner_text(), hrefs[38])
            check("card_new_40_42", "40번째=빚 탈출 수첩(debt-payoff-strategy-calc · t-debt · ko · housing) · 41번째=간이부가세 노트(simplified-vat-calc · t-vatnote · ko · tax) · 42번째=TaxTally(gst-vat-calc · t-taxtally · en · tax)",
                  hrefs[39] == DEBT_URL and "t-debt" in all_cards.nth(39).get_attribute("class")
                  and all_cards.nth(39).get_attribute("data-lang") == "ko" and all_cards.nth(39).get_attribute("data-cat") == "housing"
                  and "빚 탈출 수첩" in all_cards.nth(39).inner_text()
                  and hrefs[40] == VATNOTE_URL and "t-vatnote" in all_cards.nth(40).get_attribute("class")
                  and all_cards.nth(40).get_attribute("data-lang") == "ko" and all_cards.nth(40).get_attribute("data-cat") == "tax"
                  and "간이부가세 노트" in all_cards.nth(40).inner_text()
                  and hrefs[41] == GSTVAT_URL and "t-taxtally" in all_cards.nth(41).get_attribute("class")
                  and all_cards.nth(41).get_attribute("data-lang") == "en" and all_cards.nth(41).get_attribute("data-cat") == "tax"
                  and "TaxTally" in all_cards.nth(41).inner_text(), (hrefs[39], hrefs[40], hrefs[41]))
            check("card_new_43rd", "43번째=수령액노트(withholding-2027 · t-withhold · ko · tax)",
                  hrefs[42] == WITHHOLDING_URL and "t-withhold" in all_cards.nth(42).get_attribute("class")
                  and all_cards.nth(42).get_attribute("data-lang") == "ko" and all_cards.nth(42).get_attribute("data-cat") == "tax"
                  and "수령액노트" in all_cards.nth(42).inner_text(), hrefs[42])
            check("card_new_44_46", "44번째=누진레이더(electricity-trap · t-volt · ko · housing) · 45번째=경조사비 나침반(gyeongjosa-calc · t-gift · ko · other) · 46번째=SplitNote(tip-split-calc · t-split · en · other)",
                  hrefs[43] == ELECTRIC_URL and "t-volt" in all_cards.nth(43).get_attribute("class")
                  and all_cards.nth(43).get_attribute("data-lang") == "ko" and all_cards.nth(43).get_attribute("data-cat") == "housing"
                  and "누진레이더" in all_cards.nth(43).inner_text()
                  and hrefs[44] == GIFT_URL and "t-gift" in all_cards.nth(44).get_attribute("class")
                  and all_cards.nth(44).get_attribute("data-lang") == "ko" and all_cards.nth(44).get_attribute("data-cat") == "other"
                  and "경조사비 나침반" in all_cards.nth(44).inner_text()
                  and hrefs[45] == SPLIT_URL and "t-split" in all_cards.nth(45).get_attribute("class")
                  and all_cards.nth(45).get_attribute("data-lang") == "en" and all_cards.nth(45).get_attribute("data-cat") == "other"
                  and "SplitNote" in all_cards.nth(45).inner_text(), (hrefs[43], hrefs[44], hrefs[45]))
            check("card_new_47th", "47번째=丁未録 日本語版(jeongmirok-jp · t-miroku · ja · other)",
                  hrefs[46] == MIROKU_URL and "t-miroku" in all_cards.nth(46).get_attribute("class")
                  and all_cards.nth(46).get_attribute("data-lang") == "ja" and all_cards.nth(46).get_attribute("data-cat") == "other"
                  and "丁未録" in all_cards.nth(46).inner_text() and "四柱推命" in all_cards.nth(46).inner_text(), hrefs[46])
            check("card_new_48th", "48번째=丁未录 简体中文版(jeongmirok-zh · t-dingwei · zh · other)",
                  hrefs[47] == ZH_URL and "t-dingwei" in all_cards.nth(47).get_attribute("class")
                  and all_cards.nth(47).get_attribute("data-lang") == "zh" and all_cards.nth(47).get_attribute("data-cat") == "other"
                  and "丁未录" in all_cards.nth(47).inner_text() and "四柱八字" in all_cards.nth(47).inner_text(), hrefs[47])
            check("card_new_49_51", "49번째=요금줄임표(mvno-saving-calc · t-mvno · ko · other) · 50번째=보증금지킴표(rental-deposit-return-calc · t-deposit · ko · housing) · 51번째=MarginCart(shopify-profit-calc · t-margincart · en · seller)",
                  hrefs[48] == MVNO_URL and "t-mvno" in all_cards.nth(48).get_attribute("class")
                  and all_cards.nth(48).get_attribute("data-lang") == "ko" and all_cards.nth(48).get_attribute("data-cat") == "other"
                  and "요금줄임표" in all_cards.nth(48).inner_text()
                  and hrefs[49] == DEPOSIT_URL and "t-deposit" in all_cards.nth(49).get_attribute("class")
                  and all_cards.nth(49).get_attribute("data-lang") == "ko" and all_cards.nth(49).get_attribute("data-cat") == "housing"
                  and "보증금지킴표" in all_cards.nth(49).inner_text()
                  and hrefs[50] == MARGINCART_URL and "t-margincart" in all_cards.nth(50).get_attribute("class")
                  and all_cards.nth(50).get_attribute("data-lang") == "en" and all_cards.nth(50).get_attribute("data-cat") == "seller"
                  and "MarginCart" in all_cards.nth(50).inner_text(), (hrefs[48], hrefs[49], hrefs[50]))
            check("card_new_52_54", "52번째=전비나침반(solar-battery-ev-calc · t-evcompass · ko · other) · 53번째=구독다이어트(subscription-audit-calc · t-subdiet · ko · other) · 54번째=MetricBench(saas-metrics-calc · t-saasbench · en · seller)",
                  hrefs[51] == EVCOMPASS_URL and "t-evcompass" in all_cards.nth(51).get_attribute("class")
                  and all_cards.nth(51).get_attribute("data-lang") == "ko" and all_cards.nth(51).get_attribute("data-cat") == "other"
                  and "전비나침반" in all_cards.nth(51).inner_text()
                  and hrefs[52] == SUBSCRIBE_URL and "t-subdiet" in all_cards.nth(52).get_attribute("class")
                  and all_cards.nth(52).get_attribute("data-lang") == "ko" and all_cards.nth(52).get_attribute("data-cat") == "other"
                  and "구독다이어트" in all_cards.nth(52).inner_text()
                  and hrefs[53] == SAASBENCH_URL and "t-saasbench" in all_cards.nth(53).get_attribute("class")
                  and all_cards.nth(53).get_attribute("data-lang") == "en" and all_cards.nth(53).get_attribute("data-cat") == "seller"
                  and "MetricBench" in all_cards.nth(53).inner_text(), (hrefs[51], hrefs[52], hrefs[53]))
            check("card_new_55", "55번째=숨틈(anxiety-selfcare · t-sumteum · ko · other) — 불안 셀프케어 · 호흡·그라운딩·걱정 메모",
                  hrefs[54] == SUMTEUM_URL and "t-sumteum" in all_cards.nth(54).get_attribute("class")
                  and all_cards.nth(54).get_attribute("data-lang") == "ko" and all_cards.nth(54).get_attribute("data-cat") == "other"
                  and "숨틈" in all_cards.nth(54).inner_text() and "호흡" in all_cards.nth(54).inner_text()
                  and "그라운딩" in all_cards.nth(54).inner_text(), hrefs[54])
            check("card_new_56_57", "56번째=BidMargin(ebay-fee-profit-calc · t-bidmargin · en · seller) · 57번째=전월세 저울(rent-vs-jeonse-calc · t-rentscale · ko · housing)",
                  hrefs[55] == EBAY_URL and "t-bidmargin" in all_cards.nth(55).get_attribute("class")
                  and all_cards.nth(55).get_attribute("data-lang") == "en" and all_cards.nth(55).get_attribute("data-cat") == "seller"
                  and "BidMargin" in all_cards.nth(55).inner_text() and "eBay" in all_cards.nth(55).inner_text()
                  and hrefs[56] == RENT_URL and "t-rentscale" in all_cards.nth(56).get_attribute("class")
                  and all_cards.nth(56).get_attribute("data-lang") == "ko" and all_cards.nth(56).get_attribute("data-cat") == "housing"
                  and "전월세 저울" in all_cards.nth(56).inner_text() and "전환율" in all_cards.nth(56).inner_text()
                  and all_cards.nth(56).get_attribute("data-tags").find("법정 전월세 전환율") >= 0, (hrefs[55], hrefs[56]))
            check("card_new_58_60", "58번째=마일리지환급표(car-insurance-rebate-calc · t-mileage · ko · other) · 59번째=ISA절세노트(isa-tax-saving-calc · t-isa · ko · tax) · 60번째=DriveLedger(auto-loan-calc · t-driveledger · en · other)",
                  hrefs[57] == MILEAGE_URL and "t-mileage" in all_cards.nth(57).get_attribute("class")
                  and all_cards.nth(57).get_attribute("data-lang") == "ko" and all_cards.nth(57).get_attribute("data-cat") == "other"
                  and "마일리지환급표" in all_cards.nth(57).inner_text() and "마일리지" in all_cards.nth(57).inner_text()
                  and hrefs[58] == ISA_URL and "t-isa" in all_cards.nth(58).get_attribute("class")
                  and all_cards.nth(58).get_attribute("data-lang") == "ko" and all_cards.nth(58).get_attribute("data-cat") == "tax"
                  and "ISA절세노트" in all_cards.nth(58).inner_text() and "비과세" in all_cards.nth(58).inner_text()
                  and hrefs[59] == DRIVELEDGER_URL and "t-driveledger" in all_cards.nth(59).get_attribute("class")
                  and all_cards.nth(59).get_attribute("data-lang") == "en" and all_cards.nth(59).get_attribute("data-cat") == "other"
                  and "DriveLedger" in all_cards.nth(59).inner_text() and "Auto Loan" in all_cards.nth(59).inner_text(), (hrefs[57], hrefs[58], hrefs[59]))
            check("card_new_61_62", "61번째=청약나침반(housing-subscription-score-calc · t-cheongyak · ko · housing) · 62번째=CompoundSeed(dca-compound-calc · t-compoundseed · en · other)",
                  hrefs[60] == CHENGYAK_URL and "t-cheongyak" in all_cards.nth(60).get_attribute("class")
                  and all_cards.nth(60).get_attribute("data-lang") == "ko" and all_cards.nth(60).get_attribute("data-cat") == "housing"
                  and "청약나침반" in all_cards.nth(60).inner_text() and "84점" in all_cards.nth(60).inner_text()
                  and hrefs[61] == COMPOUNDSEED_URL and "t-compoundseed" in all_cards.nth(61).get_attribute("class")
                  and all_cards.nth(61).get_attribute("data-lang") == "en" and all_cards.nth(61).get_attribute("data-cat") == "other"
                  and "CompoundSeed" in all_cards.nth(61).inner_text() and "DCA" in all_cards.nth(61).inner_text(), (hrefs[60], hrefs[61]))
            check("card_new_63_64", "63번째=안내문 한 장(academy-notice · t-academy · ko · other) · 64번째=한잔 셈(cafe-cost-calc · t-cafe · ko · other)",
                  hrefs[62] == ACADEMY_URL and "t-academy" in all_cards.nth(62).get_attribute("class")
                  and all_cards.nth(62).get_attribute("data-lang") == "ko" and all_cards.nth(62).get_attribute("data-cat") == "other"
                  and "학원 안내문" in all_cards.nth(62).inner_text() and "안내문 한 장" in all_cards.nth(62).inner_text()
                  and hrefs[63] == CAFE_URL and "t-cafe" in all_cards.nth(63).get_attribute("class")
                  and all_cards.nth(63).get_attribute("data-lang") == "ko" and all_cards.nth(63).get_attribute("data-cat") == "other"
                  and "카페 원가계산기" in all_cards.nth(63).inner_text() and "한잔 셈" in all_cards.nth(63).inner_text(), (hrefs[62], hrefs[63]))
            check("card_new_65_66", "65번째=멍냥 요금 계산기(pet-shop-cost-calc · t-petcost · ko · other) · 66번째=마진 한눈(kr-market-margin-calc · t-krmargin · ko · seller)",
                  hrefs[64] == PET_URL and "t-petcost" in all_cards.nth(64).get_attribute("class")
                  and all_cards.nth(64).get_attribute("data-lang") == "ko" and all_cards.nth(64).get_attribute("data-cat") == "other"
                  and "멍냥 요금 계산기" in all_cards.nth(64).inner_text() and "펫호텔" in all_cards.nth(64).inner_text()
                  and hrefs[65] == KR_URL and "t-krmargin" in all_cards.nth(65).get_attribute("class")
                  and all_cards.nth(65).get_attribute("data-lang") == "ko" and all_cards.nth(65).get_attribute("data-cat") == "seller"
                  and "마진 한눈" in all_cards.nth(65).inner_text() and "오픈마켓" in all_cards.nth(65).inner_text(), (hrefs[64], hrefs[65]))
            check("card_new_67th", "67번째=StayMargin(airbnb-profit-calc · t-staymargin · en · other) — Airbnb·단기임대 수익 계산기",
                  hrefs[66] == STAYMARGIN_URL and "t-staymargin" in all_cards.nth(66).get_attribute("class")
                  and all_cards.nth(66).get_attribute("data-lang") == "en" and all_cards.nth(66).get_attribute("data-cat") == "other"
                  and "StayMargin" in all_cards.nth(66).inner_text() and "Airbnb" in all_cards.nth(66).inner_text()
                  and "15.5%" in all_cards.nth(66).get_attribute("data-tags"), (hrefs[66], all_cards.count()))
            check("card_new_68th", "68번째=연차 발생 계산기(annual-leave-calc · t-annual · ko · tax) — 입사일·회계연도 기준 연차 일수·소멸일 계산",
                  hrefs[67] == ANNUAL_URL and "t-annual" in all_cards.nth(67).get_attribute("class")
                  and all_cards.nth(67).get_attribute("data-lang") == "ko" and all_cards.nth(67).get_attribute("data-cat") == "tax"
                  and "연차 발생 계산기" in all_cards.nth(67).inner_text() and "회계연도" in all_cards.nth(67).inner_text()
                  and "근로기준법 제60조" in all_cards.nth(67).get_attribute("data-tags")
                  and "74번 공휴일·황금연휴 플래너" in all_cards.nth(67).inner_text() and "역할이 달라요" in all_cards.nth(67).inner_text(), (hrefs[67], all_cards.count()))
            check("card_new_69th", "69번째=부동산 중개보수 계산기(brokerage-fee-calc · t-broker · ko · housing) — 매매·전세·월세 중개수수료 상한 전용(5번 이사 복비·전월세 비용 계산기와 구분)",
                  hrefs[68] == BROKER_URL and "t-broker" in all_cards.nth(68).get_attribute("class")
                  and all_cards.nth(68).get_attribute("data-lang") == "ko" and all_cards.nth(68).get_attribute("data-cat") == "housing"
                  and "부동산 중개보수 계산기" in all_cards.nth(68).inner_text() and "별표 1" in all_cards.nth(68).inner_text()
                  and "공인중개사법 별표 1" in all_cards.nth(68).get_attribute("data-tags"), (hrefs[68], all_cards.count()))
            check("card_new_70th", "70번째=예금·적금 세후 이자 계산기(deposit-interest-calc · t-interest · ko · tax) — 이자소득세 15.4% 뗀 세후 이자·만기 수령액",
                  hrefs[69] == INTEREST_URL and "t-interest" in all_cards.nth(69).get_attribute("class")
                  and all_cards.nth(69).get_attribute("data-lang") == "ko" and all_cards.nth(69).get_attribute("data-cat") == "tax"
                  and "예금·적금 세후 이자 계산기" in all_cards.nth(69).inner_text() and "15.4%" in all_cards.nth(69).inner_text()
                  and "이자소득세 15.4%" in all_cards.nth(69).get_attribute("data-tags"), (hrefs[69], all_cards.count()))
            check("card_new_71st", "71번째=QR 코드 생성기 · UTM 링크 메이커(qr-utm-maker · t-qrutm · ko · seller) — 무료 QR 만들기",
                  hrefs[70] == QRUTM_URL and "t-qrutm" in all_cards.nth(70).get_attribute("class")
                  and all_cards.nth(70).get_attribute("data-lang") == "ko" and all_cards.nth(70).get_attribute("data-cat") == "seller"
                  and "QR 코드 생성기" in all_cards.nth(70).inner_text() and "UTM" in all_cards.nth(70).inner_text()
                  and "UTM 링크" in all_cards.nth(70).get_attribute("data-tags"), (hrefs[70], all_cards.count()))
            check("card_5_moving_distinct", "5번 이사 복비·전월세 비용 계산기 카드 — 69번 부동산 중개보수 계산기와 역할 구분 문구 포함",
                  hrefs[4] == "https://koreansumilim.github.io/moving-cost-calc/" and "부동산 중개보수 계산기" in all_cards.nth(4).inner_text()
                  and "이사" in all_cards.nth(4).inner_text(), hrefs[4])
            check("card_new_72nd", "72번째=알바 인건비 계산기 — 사장님 총부담(parttime-employer-cost · t-employer · ko · tax) — 주휴수당·사업주 4대보험·퇴직금",
                  hrefs[71] == PARTTIME_URL and "t-employer" in all_cards.nth(71).get_attribute("class")
                  and all_cards.nth(71).get_attribute("data-lang") == "ko" and all_cards.nth(71).get_attribute("data-cat") == "tax"
                  and "알바 인건비 계산기" in all_cards.nth(71).inner_text() and "사장님 총부담" in all_cards.nth(71).inner_text()
                  and "알바 인건비 계산기" in all_cards.nth(71).get_attribute("data-tags"), (hrefs[71], all_cards.count()))
            check("card_15_hourly_distinct", "15번 최저시급·실수령액 계산기 카드 — 72번 알바 인건비 계산기(사장님 총부담)와 역할 구분 문구 · 고용보험 1.0% 반영",
                  hrefs[14] == "https://koreansumilim.github.io/hourly-wage-calc/" and "알바 인건비 계산기" in all_cards.nth(14).inner_text()
                  and "실수령액" in all_cards.nth(14).inner_text()
                  and "고용보험 1.0%" in all_cards.nth(14).inner_text() and "고용보험 0.9%" not in all_cards.nth(14).inner_text(), hrefs[14])
            check("card_new_73rd", "73번째=2027 설날 인사말 문구 만들기 — 상황별 덕담 모음(seollal-greeting-2027 · t-seollal · ko · other) — 2027 정미년 붉은 양의 해",
                  hrefs[72] == SEOLLAL_URL and "t-seollal" in all_cards.nth(72).get_attribute("class")
                  and all_cards.nth(72).get_attribute("data-lang") == "ko" and all_cards.nth(72).get_attribute("data-cat") == "other"
                  and "설날 인사말 문구 만들기" in all_cards.nth(72).inner_text() and "덕담" in all_cards.nth(72).inner_text()
                  and "붉은 양의 해" in all_cards.nth(72).inner_text()
                  and "설날 인사말" in all_cards.nth(72).get_attribute("data-tags"), (hrefs[72], all_cards.count()))
            check("card_new_74th", "74번째=2027 공휴일·황금연휴 플래너(holiday-planner-2027 · t-holiday · ko · other) — 연차 1일이면 6일·68번 연차 발생 계산기와 역할 구분",
                  hrefs[73] == HOLIDAY_URL and "t-holiday" in all_cards.nth(73).get_attribute("class")
                  and all_cards.nth(73).get_attribute("data-lang") == "ko" and all_cards.nth(73).get_attribute("data-cat") == "other"
                  and "2027 공휴일·황금연휴 플래너" in all_cards.nth(73).inner_text() and "황금연휴" in all_cards.nth(73).inner_text()
                  and "노동절" in all_cards.nth(73).inner_text() and "제헌절" in all_cards.nth(73).inner_text()
                  and "68번 연차 계산기" in all_cards.nth(73).inner_text()
                  and "황금연휴" in all_cards.nth(73).get_attribute("data-tags"), (hrefs[73], all_cards.count()))
            check("card_new_75th", "75번째=셀러 상세페이지 금지어·과대광고 검사기(seller-word-check · t-wordcheck · ko · seller) — 금지 표현 994개·과대광고·지재권",
                  hrefs[74] == WORDCHECK_URL and "t-wordcheck" in all_cards.nth(74).get_attribute("class")
                  and all_cards.nth(74).get_attribute("data-lang") == "ko" and all_cards.nth(74).get_attribute("data-cat") == "seller"
                  and "셀러 상세페이지 금지어·과대광고 검사기" in all_cards.nth(74).inner_text() and "994개" in all_cards.nth(74).inner_text()
                  and "과대광고" in all_cards.nth(74).inner_text() and "지재권" in all_cards.nth(74).get_attribute("data-tags")
                  and "금지어" in all_cards.nth(74).get_attribute("data-tags"), (hrefs[74], all_cards.count()))
            check("card_new_76th", "76번째=국민연금 수령나이·조기·연기 계산기(national-pension-calc · t-natpension · ko · tax) — 조기 감액·연기 증액·손익분기",
                  hrefs[75] == NATIONAL_PENSION_URL and "t-natpension" in all_cards.nth(75).get_attribute("class")
                  and all_cards.nth(75).get_attribute("data-lang") == "ko" and all_cards.nth(75).get_attribute("data-cat") == "tax"
                  and "국민연금 수령나이·조기·연기 계산기" in all_cards.nth(75).inner_text() and "손익분기" in all_cards.nth(75).inner_text()
                  and "조기노령연금" in all_cards.nth(75).get_attribute("data-tags"), (hrefs[75], all_cards.count()))
            check("card_new_77th", "77번째=2027 연봉 실수령액·연봉 협상 비교 계산기(salary-calc-2027 · t-salary · ko · tax) — 간이세액표·A vs B",
                  hrefs[76] == SALARY_URL and "t-salary" in all_cards.nth(76).get_attribute("class")
                  and all_cards.nth(76).get_attribute("data-lang") == "ko" and all_cards.nth(76).get_attribute("data-cat") == "tax"
                  and "2027 연봉 실수령액 계산기" in all_cards.nth(76).inner_text() and "연봉 협상 비교" in all_cards.nth(76).inner_text()
                  and "간이세액표" in all_cards.nth(76).get_attribute("data-tags"), (hrefs[76], all_cards.count()))
            check("card_new_78th", "78번째=주유비·연비·N빵 계산기(fuel-cost-calc · t-fuel · ko · other) — 전기차 유지비 비교",
                  hrefs[77] == FUEL_URL and "t-fuel" in all_cards.nth(77).get_attribute("class")
                  and all_cards.nth(77).get_attribute("data-lang") == "ko" and all_cards.nth(77).get_attribute("data-cat") == "other"
                  and "주유비·연비·N빵 계산기" in all_cards.nth(77).inner_text() and "전기차" in all_cards.nth(77).inner_text()
                  and "N빵" in all_cards.nth(77).get_attribute("data-tags"), (hrefs[77], all_cards.count()))
            check("card_new_79th", "79번째=이미지 용량 줄이기·리사이즈·WebP 변환기(image-resize-local · t-imageresize · ko · seller)",
                  hrefs[78] == IMAGERESIZE_URL and "t-imageresize" in all_cards.nth(78).get_attribute("class")
                  and all_cards.nth(78).get_attribute("data-lang") == "ko" and all_cards.nth(78).get_attribute("data-cat") == "seller"
                  and "이미지 용량 줄이기·리사이즈·WebP 변환기" in all_cards.nth(78).inner_text() and "ZIP" in all_cards.nth(78).inner_text()
                  and "WebP 변환" in all_cards.nth(78).get_attribute("data-tags"), (hrefs[78], all_cards.count()))
            check("card_new_80th", "80번째=글자 수·바이트·단어 수 세기(text-counter · t-textcount · ko · other) — 키워드 밀도",
                  hrefs[79] == TEXTCOUNTER_URL and "t-textcount" in all_cards.nth(79).get_attribute("class")
                  and all_cards.nth(79).get_attribute("data-lang") == "ko" and all_cards.nth(79).get_attribute("data-cat") == "other"
                  and "글자 수·바이트·단어 수 세기" in all_cards.nth(79).inner_text() and "키워드 밀도" in all_cards.nth(79).inner_text()
                  and "바이트 계산기" in all_cards.nth(79).get_attribute("data-tags"), (hrefs[79], all_cards.count()))
            check("card_new_81st", "81번째=택배 규격·부피무게·운임 비교 계산기(parcel-size-calc · t-parcel · ko · seller)",
                  hrefs[80] == PARCEL_URL and "t-parcel" in all_cards.nth(80).get_attribute("class")
                  and all_cards.nth(80).get_attribute("data-lang") == "ko" and all_cards.nth(80).get_attribute("data-cat") == "seller"
                  and "택배 규격·부피무게·운임 비교 계산기" in all_cards.nth(80).inner_text() and "부피무게" in all_cards.nth(80).inner_text()
                  and "부피무게" in all_cards.nth(80).get_attribute("data-tags"), (hrefs[80], all_cards.count()))
            check("card_new_82nd", "82번째=평수·㎡ 변환기(unit-pyeong-calc · t-unitpyeong · ko · housing) — 평당 가격·만능 단위 변환",
                  hrefs[81] == UNITPYEONG_URL and "t-unitpyeong" in all_cards.nth(81).get_attribute("class")
                  and all_cards.nth(81).get_attribute("data-lang") == "ko" and all_cards.nth(81).get_attribute("data-cat") == "housing"
                  and "평수·㎡ 변환기" in all_cards.nth(81).inner_text() and "평당 가격" in all_cards.nth(81).inner_text()
                  and "평수 계산기" in all_cards.nth(81).get_attribute("data-tags"), (hrefs[81], all_cards.count()))
            check("card_new_83rd", "83번째=날짜 계산기(dday-calc · t-dday · ko · other) — D-Day·만 나이·영업일",
                  hrefs[82] == DDAY_URL and "t-dday" in all_cards.nth(82).get_attribute("class")
                  and all_cards.nth(82).get_attribute("data-lang") == "ko" and all_cards.nth(82).get_attribute("data-cat") == "other"
                  and "날짜 계산기" in all_cards.nth(82).inner_text() and "영업일" in all_cards.nth(82).inner_text()
                  and "영업일 계산" in all_cards.nth(82).get_attribute("data-tags"), (hrefs[82], all_cards.count()))
            check("card_new_84th", "84번째=BMI·기초대사량·권장 칼로리 계산기(bmi-calorie-calc · t-bmi · ko · other)",
                  hrefs[83] == BMI_URL and "t-bmi" in all_cards.nth(83).get_attribute("class")
                  and all_cards.nth(83).get_attribute("data-lang") == "ko" and all_cards.nth(83).get_attribute("data-cat") == "other"
                  and "BMI·기초대사량·권장 칼로리 계산기" in all_cards.nth(83).inner_text() and "탄단지" in all_cards.nth(83).inner_text()
                  and "기초대사량" in all_cards.nth(83).get_attribute("data-tags"), (hrefs[83], all_cards.count()))
            check("card_new_85th", "85번째=비밀번호 생성기·강도 검사기(password-generator · t-password · ko · other)",
                  hrefs[84] == PASSWORD_URL and "t-password" in all_cards.nth(84).get_attribute("class")
                  and all_cards.nth(84).get_attribute("data-lang") == "ko" and all_cards.nth(84).get_attribute("data-cat") == "other"
                  and "비밀번호 생성기" in all_cards.nth(84).inner_text() and "패스프레이즈" in all_cards.nth(84).inner_text()
                  and "패스프레이즈" in all_cards.nth(84).get_attribute("data-tags"), (hrefs[84], all_cards.count()))
            check("card_new_86th", "86번째=퍼센트·할인율·증감률·원가 역산 계산기(percent-discount-calc · t-percent · ko · other)",
                  hrefs[85] == PERCENT_URL and "t-percent" in all_cards.nth(85).get_attribute("class")
                  and all_cards.nth(85).get_attribute("data-lang") == "ko" and all_cards.nth(85).get_attribute("data-cat") == "other"
                  and "퍼센트·할인율·증감률·원가 역산 계산기" in all_cards.nth(85).inner_text() and "중복 할인" in all_cards.nth(85).inner_text()
                  and "중복 할인" in all_cards.nth(85).get_attribute("data-tags"), (hrefs[85], all_cards.count()))
            check("card_new_87th", "87번째=색상 코드 변환기·명암 대비(WCAG) 검사기(color-contrast-calc · t-contrast · ko · other)",
                  hrefs[86] == CONTRAST_URL and "t-contrast" in all_cards.nth(86).get_attribute("class")
                  and all_cards.nth(86).get_attribute("data-lang") == "ko" and all_cards.nth(86).get_attribute("data-cat") == "other"
                  and "색상 코드 변환기" in all_cards.nth(86).inner_text() and "WCAG" in all_cards.nth(86).inner_text()
                  and "WCAG" in all_cards.nth(86).get_attribute("data-tags"), (hrefs[86], all_cards.count()))
            check("card_new_88th", "88번째=랜덤 뽑기·돌림판 룰렛·팀 나누기·숫자 추첨기(random-picker · t-picker · ko · other)",
                  hrefs[87] == PICKER_URL and "t-picker" in all_cards.nth(87).get_attribute("class")
                  and all_cards.nth(87).get_attribute("data-lang") == "ko" and all_cards.nth(87).get_attribute("data-cat") == "other"
                  and "랜덤 뽑기" in all_cards.nth(87).inner_text() and "팀 나누기" in all_cards.nth(87).inner_text()
                  and "룰렛" in all_cards.nth(87).get_attribute("data-tags"), (hrefs[87], all_cards.count()))
            check("card_new_89th", "89번째=JSON 포맷터·검증기·압축·CSV 변환기(json-formatter · t-jsonfmt · ko · other)",
                  hrefs[88] == JSONFMT_URL and "t-jsonfmt" in all_cards.nth(88).get_attribute("class")
                  and all_cards.nth(88).get_attribute("data-lang") == "ko" and all_cards.nth(88).get_attribute("data-cat") == "other"
                  and "JSON 포맷터" in all_cards.nth(88).inner_text() and "CSV 변환기" in all_cards.nth(88).inner_text()
                  and "JSON 포맷터" in all_cards.nth(88).get_attribute("data-tags"), (hrefs[88], all_cards.count()))
            check("card_new_90th", "90번째=해외직구 관부가세·총액 계산기(customs-duty-calc · t-customs · ko · tax)",
                  hrefs[89] == CUSTOMS_URL and "t-customs" in all_cards.nth(89).get_attribute("class")
                  and all_cards.nth(89).get_attribute("data-lang") == "ko" and all_cards.nth(89).get_attribute("data-cat") == "tax"
                  and "해외직구 관부가세·총액 계산기" in all_cards.nth(89).inner_text() and "면세 한도" in all_cards.nth(89).inner_text()
                  and "관부가세 계산기" in all_cards.nth(89).get_attribute("data-tags"), (hrefs[89], all_cards.count()))
            check("card_new_91st", "91번째=마크다운 실시간 에디터·HTML 변환기(markdown-editor · t-markdown · ko · other)",
                  hrefs[90] == MARKDOWN_URL and "t-markdown" in all_cards.nth(90).get_attribute("class")
                  and all_cards.nth(90).get_attribute("data-lang") == "ko" and all_cards.nth(90).get_attribute("data-cat") == "other"
                  and "마크다운 실시간 에디터" in all_cards.nth(90).inner_text() and "HTML 변환기" in all_cards.nth(90).inner_text()
                  and "마크다운 에디터" in all_cards.nth(90).get_attribute("data-tags"), (hrefs[90], all_cards.count()))
            check("card_new_92nd", "92번째=세계 시간·해외 시차 변환기·글로벌 회의 시간 추천기(world-time-calc · t-worldtime · ko · other)",
                  hrefs[91] == WORLD_TIME_URL and "t-worldtime" in all_cards.nth(91).get_attribute("class")
                  and all_cards.nth(91).get_attribute("data-lang") == "ko" and all_cards.nth(91).get_attribute("data-cat") == "other"
                  and "세계 시간" in all_cards.nth(91).inner_text() and "시차 변환기" in all_cards.nth(91).inner_text()
                  and "시차 계산기" in all_cards.nth(91).get_attribute("data-tags"), (hrefs[91], all_cards.count()))
            check("card_new_93rd", "93번째=KnotLedger 미국 결혼 예산 계산기(wedding-budget-calc · t-knotledger · en · other)",
                  hrefs[92] == WEDDING_URL and "t-knotledger" in all_cards.nth(92).get_attribute("class")
                  and all_cards.nth(92).get_attribute("data-lang") == "en" and all_cards.nth(92).get_attribute("data-cat") == "other"
                  and "KnotLedger" in all_cards.nth(92).inner_text() and "하객 1인당 비용" in all_cards.nth(92).inner_text()
                  and "wedding budget calculator" in all_cards.nth(92).get_attribute("data-tags"), (hrefs[92], all_cards.count()))
            check("card_data_attrs", "93개 카드 모두 data-lang/data-cat/data-tags 보유",
                  all(c.get_attribute("data-lang") in ("ko", "en", "de", "es", "ja", "zh") and c.get_attribute("data-cat") and c.get_attribute("data-tags") for c in all_cards.all()))
            check("card_icon_href", "아이콘·제목 93개 모두 표시", pg.locator("#cardGrid .tool-card .tool-icon").count() == 93
                  and pg.locator("#cardGrid .tool-card h3").count() == 93)

            # ---- intro collapsed ----
            check("intro_compact", "상단 소개: 1줄 제목 + 1줄 부제(93종)만 기본 노출",
                  pg.locator(".intro h1").inner_text().strip() == "무료 계산기 · AI 웹툴 모음"
                  and "가입·설치 없이 바로 쓰는 무료 도구·계산기 93종" in pg.locator(".intro-sub").inner_text()
                  and pg.locator(".hero").count() == 0 and pg.locator(".hero-chips").count() == 0 and pg.locator(".hero-art").count() == 0)
            details = pg.locator(".intro-more")
            check("intro_details_closed", "긴 도구 나열 문단은 <details> 기본 접힘 · '설명 보기 ▾' 표시",
                  details.get_attribute("open") is None and pg.locator(".intro-desc").is_hidden()
                  and pg.locator(".intro-more .label-open").is_visible() and "설명 보기 ▾" in pg.locator(".intro-more summary").inner_text())
            check("intro_desc_full", "접힌 문단에 93개 도구 설명(이유식·한입큐브·하루숨·SeoulTap·청년혜택레이더·CubeShelf·PayoffNote·연금나침반·정미록·차세아낀표·FBALedger·Korean Sound Lab·빚 탈출 수첩·간이부가세 노트·TaxTally·수령액노트·누진레이더·경조사비 나침반·SplitNote·丁未録 포함) 유지 — SEO 텍스트 보존",
                  len(pg.locator(".intro-desc").text_content()) > 500 and all(k in pg.locator(".intro-desc").text_content() for k in ["한입큐브", "하루숨", "SeoulTap", "청년혜택레이더", "CubeShelf", "PayoffNote", "연금나침반", "정미록", "차세아낀표", "FBALedger", "Korean Sound Lab", "빚 탈출 수첩", "간이부가세 노트", "TaxTally", "수령액노트", "누진레이더", "경조사비 나침반", "SplitNote", "丁未録", "四柱推命", "丁未录", "四柱八字", "요금줄임표", "보증금지킴표", "MarginCart", "숨틈", "BidMargin", "전월세 저울", "마일리지환급표", "ISA절세노트", "DriveLedger", "안내문 한 장", "한잔 셈", "멍냥 요금 계산기", "마진 한눈", "StayMargin", "연차 발생", "부동산 중개보수", "예금·적금 세후 이자", "QR 코드 생성기", "UTM 링크", "알바 인건비 계산기", "사장님의 월 총부담", "설날 인사말 문구 만들기", "붉은 양의 해", "2027 공휴일·황금연휴 플래너", "공휴일 24일", "셀러 상세페이지 금지어·과대광고 검사기", "994개", "국민연금 수령나이·조기·연기 계산기", "2027 연봉 실수령액·연봉 협상 비교 계산기", "주유비·연비·N빵 계산기", "이미지 용량 줄이기·리사이즈·WebP 변환기", "글자 수·바이트·단어 수 세기", "택배 규격·부피무게·운임 비교 계산기", "평수·㎡·만능 생활 단위 변환기", "날짜 계산기", "BMI·기초대사량·권장 칼로리 계산기", "비밀번호 생성기·강도 검사기", "퍼센트·할인율·증감률·원가 역산 계산기", "색상 코드 변환기·명암 대비 검사기", "랜덤 뽑기·돌림판 룰렛·팀 나누기·숫자 추첨기", "JSON 포맷터·검증기·압축·CSV 변환기", "해외직구 관부가세·총액 계산기", "마크다운 실시간 에디터·HTML 변환기", "세계 시간·해외 시차 변환기", "KnotLedger"]))
            pg.click(".intro-more summary")
            pg.wait_for_timeout(120)
            check("intro_details_open", "설명 보기 클릭 → 펼침 + '접기 ▴' 라벨",
                  details.get_attribute("open") is not None and pg.locator(".intro-desc").is_visible()
                  and pg.locator(".intro-more .label-close").is_visible() and "접기 ▴" in pg.locator(".intro-more summary").inner_text())
            pg.click(".intro-more summary")
            pg.wait_for_timeout(120)
            check("intro_details_reclose", "다시 클릭 → 접힘", details.get_attribute("open") is None and pg.locator(".intro-desc").is_hidden())

            # ---- search + chips presence ----
            check("search_present", "실시간 검색창: label 연결 · placeholder 예시 · aria",
                  pg.locator("#toolSearch").is_visible() and pg.locator('label[for="toolSearch"]').count() == 1
                  and "최저" in (pg.locator("#toolSearch").get_attribute("placeholder") or "")
                  and "이유식" in (pg.locator("#toolSearch").get_attribute("placeholder") or "")
                  and "백색소음" in (pg.locator("#toolSearch").get_attribute("placeholder") or ""))
            lang_labels = [b.inner_text().strip() for b in pg.locator("#langChips .f-chip").all()]
            cat_labels = [b.inner_text().strip() for b in pg.locator("#catChips .f-chip").all()]
            check("lang_chips", "언어 필터 칩: 전체 / 한국어 / English / 日本語 / 中文 / DE·ES",
                  lang_labels == ["전체", "한국어", "English", "日本語", "中文", "DE·ES"], lang_labels)
            check("cat_chips", "카테고리 필터 칩: 전체 분야 / 육아·돌봄 / 세금·급여 / 주거·대출 / 셀러 / 기타",
                  cat_labels == ["전체 분야", "육아·돌봄", "세금·급여", "주거·대출", "셀러", "기타"], cat_labels)
            check("chips_scrollable", "칩 줄 가로 스크롤 가능 · 페이지 가로 넘침 0 (390px)",
                  pg.evaluate("getComputedStyle(document.querySelector('#catChips')).overflowX") == "auto"
                  and pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            check("default_status", "기본 상태 표시: 도구 93개", status_text(pg) == "도구 93개", status_text(pg))

            # ---- mobile first screen ----
            first = pg.evaluate("""() => {
                const vh = window.innerHeight;
                const q = sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; };
                const cards = [...document.querySelectorAll('#cardGrid .tool-card:not(.is-hidden)')].map(c => { const r = c.getBoundingClientRect(); return { name: c.querySelector('h3').textContent.trim().slice(0, 16), top: Math.round(r.top), bottom: Math.round(r.bottom) }; });
                return { vh, header: q('.site-header'), search: q('#toolSearch'), lang: q('#langChips'), cat: q('#catChips'),
                         fullCards: cards.filter(c => c.top >= 0 && c.bottom <= vh).length,
                         partialCards: cards.filter(c => c.top < vh && c.bottom > 0).length,
                         firstCardTop: cards[0].top, cards: cards.slice(0, 4) };
            }""")
            metrics["mobile_first_screen"] = first
            check("mobile_search_above_fold", "모바일 첫 화면(390×844)에 검색창·언어/카테고리 칩 모두 노출",
                  first["search"]["bottom"] <= first["vh"] and first["lang"]["bottom"] <= first["vh"] and first["cat"]["bottom"] <= first["vh"], first["search"])
            check("mobile_cards_above_fold", "모바일 첫 화면에 도구 카드 2개 이상 전체 + 3번째 카드 일부 노출(2~4개)",
                  first["fullCards"] >= 2 and first["partialCards"] >= 3, {"full": first["fullCards"], "partial": first["partialCards"], "cards": first["cards"]})
            pg.screenshot(path=os.path.join(ROOT, "..", "..", ".tmp", "portal_verify_mobile_initial.png"))

            # ---- every one of 29 cards individually searchable ----
            unique_queries = [
                "AI 부수익", "출산 지원금", "연말정산", "실업급여", "이사 복비", "ListCraft", "가게말",
                "호감도", "재회", "자동 분류기", "Etsy 수수료", "SellerStack", "RateLadder", "전세대출 이자",
                "최저시급", "건강보험료", "취득세", "TubeLedger", "이자줄임표", "증여나침반", "FeeClear",
                "안심돌봄노트", "FavorTier", "Schwellenlicht", "Nebenblick", "Cuentasol", "한입보드",
                "하루숨", "SeoulTap", "청년혜택레이더", "CubeShelf", "mortgage payoff", "연금나침반",
                "정미록",
                "오늘의 말씀", "Daily Grace Verse",
                "차세아낀표", "FBALedger",
                "Korean Sound Lab",
                "빚 탈출 수첩", "간이부가세 노트", "TaxTally",
                "수령액노트",
                "누진레이더", "경조사비 나침반", "SplitNote",
                "ていみろく",
                "丁未录",
                "요금줄임표", "보증금지킴표", "MarginCart",
                "전비나침반", "구독다이어트", "MetricBench",
                "숨틈",
                "BidMargin",
                "전월세 저울",
                "마일리지환급표",
                "ISA절세노트",
                "DriveLedger",
                "청약나침반",
                "CompoundSeed",
                "학원 안내문",
                "한잔 셈",
                "멍냥 요금",
                "마진 한눈",
                "StayMargin",
                "연차 발생",
                "공인중개사법",
                "이자소득세",
                "QR 코드 생성기",
                "총부담",
                "설날 인사말",
                "공휴일 달력",
                "금지어",
                "조기노령연금",
                "실수령 반영률",
                "카톡 정산",
                "WebP 변환기",
                "키워드 밀도",
                "부피무게",
                "평수 계산기",
                "디데이",
                "체질량지수",
                "패스프레이즈",
                "중복 할인",
                "명암 대비",
                "룰렛",
                "JSON 포맷터",
                "관부가세",
                "마크다운 에디터",
                "세계 시간",
                "KnotLedger",
            ]
            assert len(unique_queries) == 93
            all_ok, bad = True, []
            for i, q in enumerate(unique_queries):
                pg.fill("#toolSearch", q)
                pg.wait_for_timeout(40)
                got = visible_hrefs(pg)
                if got != [hrefs[i]]:
                    all_ok = False
                    bad.append((q, len(got), hrefs[i], got[:3]))
            check("search_each_card_unique", "93개 카드 각각 고유 검색어로 단독 검색 가능(누락 0)", all_ok, bad[:3])
            check("search_status_filtered", "검색 결과 상태 문구: 조건에 맞는 도구 1개 / 전체 93개",
                  status_text(pg) == "조건에 맞는 도구 1개 / 전체 93개", status_text(pg))

            # ---- brief keywords ----
            def search(q):
                pg.fill("#toolSearch", q)
                pg.wait_for_timeout(60)
                return visible_titles(pg)

            r = search("최저")
            check("kw_choecho", "검색 '최저' → 최저시급 계산기 포함(최저임금 언급 실업급여도 매칭)", any("최저시급" in t for t in r), r)
            r = search("육아")
            check("kw_yukah", "검색 '육아' → 육아·출산 지원금 + 한입보드 + 안심돌봄노트 + CubeShelf",
                  any("육아·출산" in t for t in r) and any("한입보드" in t for t in r) and any("안심돌봄노트" in t for t in r) and any("CubeShelf" in t for t in r), r)
            r = search("연말정산")
            check("kw_yeonmal", "검색 '연말정산' → 연말정산 계산기", len(r) == 1 and "연말정산" in r[0], r)
            r = search("Etsy")
            check("kw_etsy", "검색 'Etsy' → ListCraft AI·Etsy 수수료 계산기·SellerStack·FavorTier 4종",
                  len(r) == 4 and any("ListCraft" in t for t in r) and any("Etsy 수수료" in t for t in r)
                  and any("SellerStack" in t for t in r) and any("FavorTier" in t for t in r), r)
            r = search("돌봄")
            check("kw_dolbom", "검색 '돌봄' → 안심돌봄노트 포함", any("안심돌봄노트" in t for t in r), r)
            r = search("독일")
            check("kw_germany", "검색 '독일' → Schwellenlicht·Nebenblick 2종", len(r) == 2 and any("Schwellenlicht" in t for t in r) and any("Nebenblick" in t for t in r), r)
            r = search("이유식")
            check("kw_babyfood", "검색 '이유식' → 한입보드 · CubeShelf 2종", len(r) == 2 and any("한입보드" in t for t in r) and any("CubeShelf" in t for t in r), r)
            r = search("3일 알레르기")
            check("kw_multiword", "다중 키워드 '3일 알레르기' → 한입보드", len(r) == 1 and "한입보드" in r[0], r)
            r = search("한입큐브")
            check("kw_alias_old", "이전 이름 '한입큐브' 검색도 한입보드 1종(별칭 태그 유지)", len(r) == 1 and "한입보드" in r[0], r)
            r = search("  ETsy  ")  # 대소문자·공백 무시
            check("kw_case_space", "대소문자·앞뒤 공백 무시(Etsy)", len(r) == 4, len(r))
            r = search("하루숨")
            check("kw_harusum", "검색 '하루숨' → 하루숨 1종", len(r) == 1 and "하루숨" in r[0], r)
            r = search("백색소음")
            check("kw_whitenoise", "검색 '백색소음' → 하루숨 1종", len(r) == 1 and "하루숨" in r[0], r)
            r = search("플립")
            check("kw_flipclock", "검색 '플립' → 하루숨 1종", len(r) == 1 and "하루숨" in r[0], r)
            r = search("SeoulTap")
            check("kw_seoultap", "검색 'SeoulTap' → SeoulTap 1종", len(r) == 1 and "SeoulTap" in r[0], r)
            r = search("기후동행")
            check("kw_climatecard", "검색 '기후동행' → SeoulTap 1종", len(r) == 1 and "SeoulTap" in r[0], r)
            r = search("청년미래적금")
            check("kw_youthsavings", "검색 '청년미래적금' → 청년혜택레이더 1종", len(r) == 1 and "청년혜택레이더" in r[0], r)
            r = search("청년지원금")
            check("kw_youthbenefit", "검색 '청년지원금' → 청년혜택레이더 1종", len(r) == 1 and "청년혜택레이더" in r[0], r)
            r = search("청년월세")
            check("kw_youthrent", "검색 '청년월세' → 청년혜택레이더 1종", len(r) == 1 and "청년혜택레이더" in r[0], r)
            r = search("CubeShelf")
            check("kw_cubeshelf", "검색 'CubeShelf' → CubeShelf 1종", len(r) == 1 and "CubeShelf" in r[0], r)
            r = search("freezer")
            check("kw_freezer", "검색 'freezer' → CubeShelf 1종", len(r) == 1 and "CubeShelf" in r[0], r)
            r = search("baby food")
            check("kw_babyfood_en", "검색 'baby food' → CubeShelf 1종", len(r) == 1 and "CubeShelf" in r[0], r)
            r = search("연금나침반")
            check("kw_pension", "검색 '연금나침반' → 연금나침반 1종", len(r) == 1 and "연금나침반" in r[0], r)
            r = search("ISA 만기")
            check("kw_isa", "검색 'ISA 만기' → 연금나침반 + ISA절세노트 2종", len(r) == 2 and any("연금나침반" in t for t in r) and any("ISA절세노트" in t for t in r), r)
            r = search("연금저축")
            check("kw_pension_savings", "검색 '연금저축' → 연말정산 계산기 + 연금나침반 + ISA절세노트 3종", len(r) == 3 and any("연말정산" in t for t in r) and any("연금나침반" in t for t in r) and any("ISA절세노트" in t for t in r), r)
            r = search("PayoffNote")
            check("kw_payoffnote", "검색 'PayoffNote' → PayoffNote 1종", len(r) == 1 and "PayoffNote" in r[0], r)
            r = search("mortgage")
            check("kw_mortgage", "검색 'mortgage' → PayoffNote 1종", len(r) == 1 and "PayoffNote" in r[0], r)
            r = search("biweekly")
            check("kw_biweekly", "검색 'biweekly' → PayoffNote + CompoundSeed 2종(격주 상환·격주 적립)",
                  len(r) == 2 and any("PayoffNote" in x for x in r) and any("CompoundSeed" in x for x in r), r)
            r = search("정미록")
            check("kw_saju_brand", "검색 '정미록' → 정미록 1종", len(r) == 1 and "정미록" in r[0], r)
            r = search("사주")
            check("kw_saju", "검색 '사주' → 정미록 1종", len(r) == 1 and "정미록" in r[0], r)
            r = search("신년운세")
            check("kw_newyear", "검색 '신년운세' → 정미록 1종", len(r) == 1 and "정미록" in r[0], r)
            r = search("만세력")
            check("kw_manseoryeok", "검색 '만세력' → 정미록 1종", len(r) == 1 and "정미록" in r[0], r)
            r = search("빚 탈출")
            check("kw_debt", "검색 '빚 탈출' → 빚 탈출 수첩 1종", len(r) == 1 and "빚 탈출 수첩" in r[0], r)
            r = search("눈사태")
            check("kw_avalanche", "검색 '눈사태' → 빚 탈출 수첩 1종", len(r) == 1 and "빚 탈출 수첩" in r[0], r)
            r = search("간이과세")
            check("kw_simplified_vat", "검색 '간이과세' → 간이부가세 노트 1종", len(r) == 1 and "간이부가세 노트" in r[0], r)
            r = search("부가가치율")
            check("kw_value_ratio", "검색 '부가가치율' → 간이부가세 노트 1종", len(r) == 1 and "간이부가세 노트" in r[0], r)
            r = search("gst calculator")
            check("kw_gst", "검색 'gst calculator' → TaxTally 1종", len(r) == 1 and "TaxTally" in r[0], r)
            r = search("invoice tax calculator")
            check("kw_invoice_tax", "검색 'invoice tax calculator' → TaxTally 1종", len(r) == 1 and "TaxTally" in r[0], r)
            r = search("원천징수")
            check("kw_withholding", "검색 '원천징수' → 수령액노트 1종", len(r) == 1 and "수령액노트" in r[0], r)
            r = search("누진레이더")
            check("kw_electricity_brand", "검색 '누진레이더' → 누진레이더 1종", len(r) == 1 and "누진레이더" in r[0], r)
            r = search("전기요금")
            check("kw_electricity", "검색 '전기요금' → 누진레이더 1종", len(r) == 1 and "누진레이더" in r[0], r)
            r = search("슈퍼유저")
            check("kw_superuser", "검색 '슈퍼유저' → 누진레이더 1종", len(r) == 1 and "누진레이더" in r[0], r)
            r = search("경조사비")
            check("kw_gift", "검색 '경조사비' → 경조사비 나침반 1종", len(r) == 1 and "경조사비 나침반" in r[0], r)
            r = search("축의금")
            check("kw_gyeongjosa", "검색 '축의금' → 경조사비 나침반 1종", len(r) == 1 and "경조사비 나침반" in r[0], r)
            r = search("bill split")
            check("kw_billsplit", "검색 'bill split' → SplitNote 1종", len(r) == 1 and "SplitNote" in r[0], r)
            r = search("tip calculator")
            check("kw_tip", "검색 'tip calculator' → SplitNote 1종", len(r) == 1 and "SplitNote" in r[0], r)
            r = search("四柱推命")
            check("kw_shichusuimei", "검색 '四柱推命' → 丁未録(日本語版) 1종", len(r) == 1 and "丁未録" in r[0], r)
            r = search("大運")
            check("kw_dayun", "검색 '大運' → 丁未録(日本語版) 1종", len(r) == 1 and "丁未録" in r[0], r)
            r = search("年運")
            check("kw_nenun", "검색 '年運' → 丁未録(日本語版) 1종", len(r) == 1 and "丁未録" in r[0], r)
            r = search("ていみろく")
            check("kw_miroku_yomi", "검색 'ていみろく' → 丁未録(日本語版) 1종", len(r) == 1 and "丁未録" in r[0], r)
            r = search("四柱八字")
            check("kw_sizibazi", "검색 '四柱八字' → 丁未录(중국어 간체판) 1종", len(r) == 1 and "丁未录" in r[0], r)
            r = search("八字排盘")
            check("kw_bazi", "검색 '八字排盘' → 丁未录(중국어 간체판) 1종", len(r) == 1 and "丁未录" in r[0], r)
            r = search("流年")
            check("kw_liunian", "검색 '流年' → 丁未录(중국어 간체판) 1종", len(r) == 1 and "丁未录" in r[0], r)
            r = search("合盘")
            check("kw_hepan", "검색 '合盘' → 丁未录(중국어 간체판) 1종", len(r) == 1 and "丁未录" in r[0], r)
            r = search("丁未录")
            check("kw_dingweilu", "검색 '丁未录' → 丁未录(중국어 간체판) 1종", len(r) == 1 and "丁未录" in r[0], r)
            r = search("요금줄임표")
            check("kw_mvno_brand", "검색 '요금줄임표' → 요금줄임표 1종", len(r) == 1 and "요금줄임표" in r[0], r)
            r = search("알뜰폰")
            check("kw_mvno", "검색 '알뜰폰' → 요금줄임표 1종", len(r) == 1 and "요금줄임표" in r[0], r)
            r = search("보증금지킴표")
            check("kw_deposit_brand", "검색 '보증금지킴표' → 보증금지킴표 1종", len(r) == 1 and "보증금지킴표" in r[0], r)
            r = search("임차권등기")
            check("kw_deposit", "검색 '임차권등기' → 보증금지킴표 1종", len(r) == 1 and "보증금지킴표" in r[0], r)
            r = search("MarginCart")
            check("kw_margincart_brand", "검색 'MarginCart' → MarginCart 1종", len(r) == 1 and "MarginCart" in r[0], r)
            r = search("break even roas")
            check("kw_margincart", "검색 'break even roas' → MarginCart 1종", len(r) == 1 and "MarginCart" in r[0], r)
            r = search("전비나침반")
            check("kw_evcompass_brand", "검색 '전비나침반' → 전비나침반 1종", len(r) == 1 and "전비나침반" in r[0], r)
            r = search("전기차 보조금")
            check("kw_evsubsidy", "검색 '전기차 보조금' → 전비나침반 1종", len(r) == 1 and "전비나침반" in r[0], r)
            r = search("구독다이어트")
            check("kw_subdiet_brand", "검색 '구독다이어트' → 구독다이어트 1종", len(r) == 1 and "구독다이어트" in r[0], r)
            r = search("구독료")
            check("kw_subscription", "검색 '구독료' → 구독다이어트 1종", len(r) == 1 and "구독다이어트" in r[0], r)
            r = search("MetricBench")
            check("kw_saasbench_brand", "검색 'MetricBench' → MetricBench 1종", len(r) == 1 and "MetricBench" in r[0], r)
            r = search("saas metrics")
            check("kw_saasmetrics", "검색 'saas metrics' → MetricBench 1종", len(r) == 1 and "MetricBench" in r[0], r)
            r = search("숨틈")
            check("kw_sumteum_brand", "검색 '숨틈' → 숨틈 1종", len(r) == 1 and "숨틈" in r[0], r)
            r = search("불안")
            check("kw_anxiety", "검색 '불안' → 숨틈 1종", len(r) == 1 and "숨틈" in r[0], r)
            r = search("그라운딩")
            check("kw_grounding", "검색 '그라운딩' → 숨틈 1종", len(r) == 1 and "숨틈" in r[0], r)
            r = search("걱정 메모")
            check("kw_worry", "검색 '걱정 메모' → 숨틈 1종", len(r) == 1 and "숨틈" in r[0], r)
            r = search("Sumteum")
            check("kw_sumteum_en", "검색 'Sumteum' → 숨틈 1종", len(r) == 1 and "숨틈" in r[0], r)
            r = search("BidMargin")
            check("kw_bidmargin_brand", "검색 'BidMargin' → BidMargin 1종", len(r) == 1 and "BidMargin" in r[0], r)
            r = search("ebay")
            check("kw_ebay", "검색 'ebay' → BidMargin 1종", len(r) == 1 and "BidMargin" in r[0], r)
            r = search("promoted listings")
            check("kw_promoted_listings", "검색 'promoted listings' → BidMargin 1종", len(r) == 1 and "BidMargin" in r[0], r)
            r = search("final value fee")
            check("kw_final_value_fee", "검색 'final value fee' → BidMargin 1종", len(r) == 1 and "BidMargin" in r[0], r)
            r = search("전월세 저울")
            check("kw_rentscale_brand", "검색 '전월세 저울' → 전월세 저울 1종", len(r) == 1 and "전월세 저울" in r[0], r)
            r = search("임대차보호법")
            check("kw_rent_law", "검색 '임대차보호법' → 전월세 저울 1종", len(r) == 1 and "전월세 저울" in r[0], r)
            r = search("법정 전월세 전환율")
            check("kw_legal_conversion", "검색 '법정 전월세 전환율' → 전월세 저울 1종", len(r) == 1 and "전월세 저울" in r[0], r)
            r = search("기회비용")
            check("kw_opportunity_cost", "검색 '기회비용' → 전월세 저울 1종", len(r) == 1 and "전월세 저울" in r[0], r)
            r = search("마일리지환급표")
            check("kw_mileage_brand", "검색 '마일리지환급표' → 마일리지환급표 1종", len(r) == 1 and "마일리지환급표" in r[0], r)
            r = search("주행거리")
            check("kw_mileage", "검색 '주행거리' → 마일리지환급표 1종", len(r) == 1 and "마일리지환급표" in r[0], r)
            r = search("자동차보험")
            check("kw_car_insurance", "검색 '자동차보험' → 마일리지환급표 1종", len(r) == 1 and "마일리지환급표" in r[0], r)
            r = search("ISA절세노트")
            check("kw_isa_brand", "검색 'ISA절세노트' → ISA절세노트 1종", len(r) == 1 and "ISA절세노트" in r[0], r)
            r = search("일반계좌")
            check("kw_isa_general", "검색 '일반계좌' → ISA절세노트 1종", len(r) == 1 and "ISA절세노트" in r[0], r)
            r = search("손익통산")
            check("kw_isa_netting", "검색 '손익통산' → ISA절세노트 1종", len(r) == 1 and "ISA절세노트" in r[0], r)
            r = search("DriveLedger")
            check("kw_driveledger_brand", "검색 'DriveLedger' → DriveLedger 1종", len(r) == 1 and "DriveLedger" in r[0], r)
            r = search("auto loan")
            check("kw_autoloan", "검색 'auto loan' → DriveLedger 1종", len(r) == 1 and "DriveLedger" in r[0], r)
            r = search("trade-in")
            check("kw_tradein", "검색 'trade-in' → DriveLedger 1종", len(r) == 1 and "DriveLedger" in r[0], r)
            r = search("청약나침반")
            check("kw_cheongyak_brand", "검색 '청약나침반' → 청약나침반 1종", len(r) == 1 and "청약나침반" in r[0], r)
            r = search("청약 가점")
            check("kw_cheongyak_score", "검색 '청약 가점' → 청약나침반 1종", len(r) == 1 and "청약나침반" in r[0], r)
            r = search("CompoundSeed")
            check("kw_compoundseed_brand", "검색 'CompoundSeed' → CompoundSeed 1종", len(r) == 1 and "CompoundSeed" in r[0], r)
            r = search("compound interest")
            check("kw_compound_interest", "검색 'compound interest' → CompoundSeed 1종", len(r) == 1 and "CompoundSeed" in r[0], r)

            r = search("학원 안내문")
            check("kw_academy_brand", "검색 '학원 안내문' → 안내문 한 장 1종", len(r) == 1 and "학원 안내문" in r[0], r)
            r = search("교습비 환불 기준")
            check("kw_academy_refund", "검색 '교습비 환불 기준' → 안내문 한 장 1종", len(r) == 1 and "학원 안내문" in r[0], r)
            r = search("한잔 셈")
            check("kw_cafecalc_brand", "검색 '한잔 셈' → 한잔 셈 1종", len(r) == 1 and "한잔 셈" in r[0], r)
            r = search("카페 원가계산기")
            check("kw_cafecalc", "검색 '카페 원가계산기' → 한잔 셈 1종", len(r) == 1 and "한잔 셈" in r[0], r)
            r = search("원재료")
            check("kw_cafecalc_bep", "검색 '원재료' → 한잔 셈 1종", len(r) == 1 and "한잔 셈" in r[0], r)

            r = search("멍냥 요금")
            check("kw_petcost_brand", "검색 '멍냥 요금' → 멍냥 요금 계산기 1종", len(r) == 1 and "멍냥 요금 계산기" in r[0], r)
            r = search("애견미용")
            check("kw_petcost_grooming", "검색 '애견미용' → 멍냥 요금 계산기 1종", len(r) == 1 and "멍냥 요금 계산기" in r[0], r)
            r = search("펫호텔")
            check("kw_petcost_hotel", "검색 '펫호텔' → 멍냥 요금 계산기 1종", len(r) == 1 and "멍냥 요금 계산기" in r[0], r)
            r = search("마진 한눈")
            check("kw_krmargin_brand", "검색 '마진 한눈' → 마진 한눈 1종", len(r) == 1 and "마진 한눈" in r[0], r)
            r = search("오픈마켓")
            check("kw_krmargin_market", "검색 '오픈마켓' → 마진 한눈 1종", len(r) == 1 and "마진 한눈" in r[0], r)
            r = search("스마트스토어")
            check("kw_krmargin_smartstore", "검색 '스마트스토어' → 마진 한눈 1종", len(r) == 1 and "마진 한눈" in r[0], r)

            r = search("StayMargin")
            check("kw_staymargin_brand", "검색 'StayMargin' → StayMargin 1종", len(r) == 1 and "StayMargin" in r[0], r)
            r = search("Airbnb")
            check("kw_staymargin_airbnb", "검색 'Airbnb' → StayMargin 1종", len(r) == 1 and "StayMargin" in r[0], r)
            r = search("에어비앤비")
            check("kw_staymargin_ko", "검색 '에어비앤비' → StayMargin 1종", len(r) == 1 and "StayMargin" in r[0], r)
            r = search("호스트")
            check("kw_staymargin_host", "검색 '호스트' → StayMargin 1종", len(r) == 1 and "StayMargin" in r[0], r)

            r = search("연차 발생")
            check("kw_annual_leave", "검색 '연차 발생' → 연차 발생 계산기 1종", len(r) == 1 and "연차 발생" in r[0], r)
            r = search("회계연도")
            check("kw_annual_fiscal", "검색 '회계연도' → 연차 발생 계산기 1종", len(r) == 1 and "연차 발생" in r[0], r)
            r = search("연차 소멸일")
            check("kw_annual_expire", "검색 '연차 소멸일' → 연차 발생 계산기 1종", len(r) == 1 and "연차 발생" in r[0], r)
            r = search("연차")
            check("kw_annual_two", "검색 '연차' → 연차 발생 계산기 + 실업급여·퇴직금(연차수당) + 2027 공휴일·황금연휴 플래너 3종",
                  len(r) == 3 and any("연차 발생" in t for t in r) and any("실업급여" in t for t in r) and any("2027 공휴일·황금연휴 플래너" in t for t in r), r)

            r = search("공인중개사법")
            check("kw_broker_law", "검색 '공인중개사법' → 부동산 중개보수 계산기 1종", len(r) == 1 and "부동산 중개보수 계산기" in r[0], r)
            r = search("중개보수 상한요율")
            check("kw_broker_rate", "검색 '중개보수 상한요율' → 부동산 중개보수 계산기 1종", len(r) == 1 and "부동산 중개보수 계산기" in r[0], r)
            r = search("중개수수료")
            check("kw_broker_fee", "검색 '중개수수료' → 부동산 중개보수 계산기 1종", len(r) == 1 and "부동산 중개보수 계산기" in r[0], r)
            r = search("중개보수")
            check("kw_broker_three", "검색 '중개보수' → 부동산 중개보수 계산기 + 전월세 저울 + 이사 복비·전월세 비용 계산기 3종",
                  len(r) == 3 and any("부동산 중개보수" in t for t in r) and any("전월세 저울" in t for t in r)
                  and any("이사 복비" in t for t in r), r)
            r = search("이자소득세")
            check("kw_interest_tax", "검색 '이자소득세' → 예금·적금 세후 이자 계산기 1종", len(r) == 1 and "예금·적금 세후 이자 계산기" in r[0], r)
            r = search("비과세종합저축")
            check("kw_interest_taxfree", "검색 '비과세종합저축' → 예금·적금 세후 이자 계산기 1종", len(r) == 1 and "예금·적금 세후 이자 계산기" in r[0], r)
            r = search("세후 이자")
            check("kw_interest_aftertax", "검색 '세후 이자' → 예금·적금 세후 이자 계산기 1종", len(r) == 1 and "예금·적금 세후 이자 계산기" in r[0], r)
            r = search("QR 코드")
            check("kw_qrutm_qr", "검색 'QR 코드' → QR 코드 생성기·UTM 링크 메이커 1종", len(r) == 1 and "QR 코드 생성기" in r[0], r)
            r = search("UTM")
            check("kw_qrutm_utm", "검색 'UTM' → QR 코드 생성기·UTM 링크 메이커 1종", len(r) == 1 and "QR 코드 생성기" in r[0], r)

            r = search("총부담")
            check("kw_parttime_total", "검색 '총부담' → 알바 인건비 계산기 1종", len(r) == 1 and "알바 인건비 계산기" in r[0], r)
            r = search("알바 인건비")
            check("kw_parttime_name", "검색 '알바 인건비' → 최저시급·실수령액 계산기(역할 안내 문구) + 알바 인건비 계산기 2종",
                  len(r) == 2 and any("알바 인건비 계산기" in t for t in r) and any("최저시급" in t for t in r), r)
            r = search("사업주")
            check("kw_parttime_employer", "검색 '사업주' → 알바 인건비 계산기 1종", len(r) == 1 and "알바 인건비 계산기" in r[0], r)
            r = search("시간당 실질 인건비")
            check("kw_parttime_hourly", "검색 '시간당 실질 인건비' → 알바 인건비 계산기 1종", len(r) == 1 and "알바 인건비 계산기" in r[0], r)
            r = search("주휴수당")
            check("kw_parttime_holiday", "검색 '주휴수당' → 최저시급·실수령액 계산기 + 알바 인건비 계산기 2종",
                  len(r) == 2 and any("알바 인건비 계산기" in t for t in r) and any("최저시급" in t for t in r), r)
            r = search("4대보험")
            check("kw_parttime_insurance", "검색 '4대보험' → 최저시급·실수령액 계산기 + 알바 인건비 계산기 2종",
                  len(r) == 2 and any("알바 인건비 계산기" in t for t in r) and any("최저시급" in t for t in r), r)
            r = search("퇴직금")
            check("kw_parttime_severance", "검색 '퇴직금' → 실업급여·퇴직금 계산기 + 알바 인건비 계산기 2종",
                  len(r) == 2 and any("알바 인건비 계산기" in t for t in r) and any("실업급여" in t for t in r), r)
            r = search("인건비")
            check("kw_parttime_four", "검색 '인건비' → 최저시급·실수령액 계산기(안내 문구) + 한잔 셈 + 멍냥 요금 계산기 + 알바 인건비 계산기 4종",
                  len(r) == 4 and any("알바 인건비 계산기" in t for t in r) and any("한잔 셈" in t for t in r) and any("멍냥 요금" in t for t in r) and any("최저시급" in t for t in r), r)

            r = search("설날 인사말")
            check("kw_seollal_greeting", "검색 '설날 인사말' → 설날 인사말 문구 만들기 1종", len(r) == 1 and "설날 인사말 문구 만들기" in r[0], r)
            r = search("덕담")
            check("kw_seollal_deokdam", "검색 '덕담' → 설날 인사말 문구 만들기 1종", len(r) == 1 and "설날 인사말 문구 만들기" in r[0], r)
            r = search("세배")
            check("kw_seollal_sebae", "검색 '세배' → 설날 인사말 문구 만들기 1종", len(r) == 1 and "설날 인사말 문구 만들기" in r[0], r)
            r = search("명절")
            check("kw_seollal_holiday", "검색 '명절' → 설날 인사말 문구 만들기 1종", len(r) == 1 and "설날 인사말 문구 만들기" in r[0], r)
            r = search("복주머니")
            check("kw_seollal_pouch", "검색 '복주머니' → 설날 인사말 문구 만들기 1종", len(r) == 1 and "설날 인사말 문구 만들기" in r[0], r)
            r = search("새해 인사말")
            check("kw_seollal_newyear", "검색 '새해 인사말' → 설날 인사말 문구 만들기 1종", len(r) == 1 and "설날 인사말 문구 만들기" in r[0], r)

            r = search("황금연휴")
            check("kw_holiday_golden", "검색 '황금연휴' → 2027 공휴일·황금연휴 플래너 + 연차 발생 계산기(74번 역할 안내 문구) 2종", len(r) == 2 and any("2027 공휴일·황금연휴 플래너" in t for t in r) and any("연차 발생" in t for t in r), r)
            r = search("대체공휴일")
            check("kw_holiday_substitute", "검색 '대체공휴일' → 2027 공휴일·황금연휴 플래너 1종", len(r) == 1 and "2027 공휴일·황금연휴 플래너" in r[0], r)
            r = search("제헌절")
            check("kw_holiday_constitution", "검색 '제헌절' → 2027 공휴일·황금연휴 플래너 1종", len(r) == 1 and "2027 공휴일·황금연휴 플래너" in r[0], r)
            r = search("노동절")
            check("kw_holiday_labor", "검색 '노동절' → 2027 공휴일·황금연휴 플래너 1종", len(r) == 1 and "2027 공휴일·황금연휴 플래너" in r[0], r)
            r = search("공휴일 달력")
            check("kw_holiday_calendar", "검색 '공휴일 달력' → 2027 공휴일·황금연휴 플래너 1종", len(r) == 1 and "2027 공휴일·황금연휴 플래너" in r[0], r)
            r = search("연차 배분")
            check("kw_holiday_allocate", "검색 '연차 배분' → 2027 공휴일·황금연휴 플래너 1종", len(r) == 1 and "2027 공휴일·황금연휴 플래너" in r[0], r)

            r = search("금지어")
            check("kw_wordcheck_banned", "검색 '금지어' → 셀러 상세페이지 금지어·과대광고 검사기 1종", len(r) == 1 and "셀러 상세페이지 금지어·과대광고 검사기" in r[0], r)
            r = search("과대광고")
            check("kw_wordcheck_exaggeration", "검색 '과대광고' → 셀러 상세페이지 금지어·과대광고 검사기 1종", len(r) == 1 and "셀러 상세페이지 금지어·과대광고 검사기" in r[0], r)
            r = search("상세페이지")
            check("kw_wordcheck_detail", "검색 '상세페이지' → 셀러 상세페이지 금지어·과대광고 검사기 1종", len(r) == 1 and "셀러 상세페이지 금지어·과대광고 검사기" in r[0], r)
            r = search("표시광고법")
            check("kw_wordcheck_law", "검색 '표시광고법' → 셀러 상세페이지 금지어·과대광고 검사기 1종", len(r) == 1 and "셀러 상세페이지 금지어·과대광고 검사기" in r[0], r)
            r = search("지재권")
            check("kw_wordcheck_ip", "검색 '지재권' → 셀러 상세페이지 금지어·과대광고 검사기 1종", len(r) == 1 and "셀러 상세페이지 금지어·과대광고 검사기" in r[0], r)
            r = search("상표")
            check("kw_wordcheck_trademark", "검색 '상표' → 셀러 상세페이지 금지어·과대광고 검사기 1종", len(r) == 1 and "셀러 상세페이지 금지어·과대광고 검사기" in r[0], r)
            r = search("994개")
            check("kw_wordcheck_count", "검색 '994개' → 셀러 상세페이지 금지어·과대광고 검사기 1종", len(r) == 1 and "셀러 상세페이지 금지어·과대광고 검사기" in r[0], r)

            r = search("국민연금")
            check("kw_natpension_three", "검색 '국민연금' → 국민연금 수령나이 계산기 + 연금나침반·최저시급 카드 안내(역할 구분) 포함", len(r) == 5 and any("국민연금 수령나이·조기·연기 계산기" in t for t in r) and any("연금나침반" in t for t in r), r)
            r = search("조기노령연금")
            check("kw_natpension_early", "검색 '조기노령연금' → 국민연금 수령나이·조기·연기 계산기 1종", len(r) == 1 and "국민연금 수령나이·조기·연기 계산기" in r[0], r)
            r = search("연봉 협상")
            check("kw_salary_negotiation", "검색 '연봉 협상' → 2027 연봉 실수령액 계산기 + 최저시급 계산기(역할 안내) 2종", len(r) == 2 and any("2027 연봉 실수령액 계산기" in t for t in r) and any("최저시급" in t for t in r), r)
            r = search("간이세액표")
            check("kw_salary_table", "검색 '간이세액표' → 2027 연봉 실수령액 계산기 1종", len(r) == 1 and "2027 연봉 실수령액 계산기" in r[0], r)
            r = search("주유비")
            check("kw_fuel", "검색 '주유비' → 주유비·연비·N빵 계산기 + 차세아낀표(역할 안내) 2종", len(r) == 2 and any("주유비·연비·N빵 계산기" in t for t in r) and any("차세아낀표" in t for t in r), r)
            r = search("이미지 리사이즈")
            check("kw_imageresize", "검색 '이미지 리사이즈' → 이미지 용량 줄이기·리사이즈·WebP 변환기 1종", len(r) == 1 and "이미지 용량 줄이기·리사이즈·WebP 변환기" in r[0], r)
            r = search("EUC-KR")
            check("kw_textcounter", "검색 'EUC-KR' → 글자 수·바이트·단어 수 세기 1종", len(r) == 1 and "글자 수·바이트·단어 수 세기" in r[0], r)
            r = search("택배")
            check("kw_parcel", "검색 '택배' → 택배 규격·부피무게·운임 비교 계산기 1종", len(r) == 1 and "택배 규격·부피무게·운임 비교 계산기" in r[0], r)
            r = search("우체국")
            check("kw_parcel_post", "검색 '우체국' → 택배 규격·부피무게·운임 비교 계산기 1종", len(r) == 1 and "택배 규격·부피무게·운임 비교 계산기" in r[0], r)

            r = search("평수")
            check("kw_unitpyeong", "검색 '평수' → 평수·㎡ 변환기 1종", len(r) == 1 and "평수·㎡ 변환기" in r[0], r)
            r = search("평당 가격")
            check("kw_unitpyeong_ppyeong", "검색 '평당 가격' → 평수·㎡ 변환기 1종", len(r) == 1 and "평수·㎡ 변환기" in r[0], r)
            r = search("디데이")
            check("kw_dday", "검색 '디데이' → 날짜 계산기 1종", len(r) == 1 and "날짜 계산기" in r[0], r)
            r = search("영업일")
            check("kw_dday_business", "검색 '영업일' → 날짜 계산기 1종", len(r) == 1 and "날짜 계산기" in r[0], r)
            r = search("체질량지수")
            check("kw_bmi", "검색 '체질량지수' → BMI·기초대사량·권장 칼로리 계산기 1종", len(r) == 1 and "BMI·기초대사량·권장 칼로리 계산기" in r[0], r)
            r = search("기초대사량")
            check("kw_bmi_bmr", "검색 '기초대사량' → BMI·기초대사량·권장 칼로리 계산기 1종", len(r) == 1 and "BMI·기초대사량·권장 칼로리 계산기" in r[0], r)
            r = search("비밀번호 생성기")
            check("kw_password", "검색 '비밀번호 생성기' → 비밀번호 생성기·강도 검사기 1종", len(r) == 1 and "비밀번호 생성기" in r[0], r)
            r = search("패스프레이즈")
            check("kw_password_phrase", "검색 '패스프레이즈' → 비밀번호 생성기·강도 검사기 1종", len(r) == 1 and "비밀번호 생성기" in r[0], r)
            r = search("중복 할인")
            check("kw_percent", "검색 '중복 할인' → 퍼센트·할인율·증감률·원가 역산 계산기 1종", len(r) == 1 and "퍼센트·할인율·증감률·원가 역산 계산기" in r[0], r)
            r = search("원가 역산")
            check("kw_percent_cost", "검색 '원가 역산' → 퍼센트·할인율·증감률·원가 역산 계산기 1종", len(r) == 1 and "퍼센트·할인율·증감률·원가 역산 계산기" in r[0], r)
            r = search("WCAG")
            check("kw_contrast", "검색 'WCAG' → 색상 코드 변환기·명암 대비 검사기 1종", len(r) == 1 and "색상 코드 변환기" in r[0], r)
            r = search("명암 대비")
            check("kw_contrast_contrast", "검색 '명암 대비' → 색상 코드 변환기·명암 대비 검사기 1종", len(r) == 1 and "색상 코드 변환기" in r[0], r)
            r = search("돌림판")
            check("kw_picker", "검색 '돌림판' → 랜덤 뽑기·돌림판 룰렛·팀 나누기·숫자 추첨기 1종", len(r) == 1 and "랜덤 뽑기" in r[0], r)
            r = search("로또")
            check("kw_picker_lotto", "검색 '로또' → 랜덤 뽑기·돌림판 룰렛·팀 나누기·숫자 추첨기 1종", len(r) == 1 and "랜덤 뽑기" in r[0], r)
            r = search("JSON 포맷터")
            check("kw_jsonfmt", "검색 'JSON 포맷터' → JSON 포맷터·검증기·압축·CSV 변환기 1종", len(r) == 1 and "JSON 포맷터" in r[0], r)
            r = search("CSV 변환")
            check("kw_jsonfmt_csv", "검색 'CSV 변환' → JSON 포맷터·검증기·압축·CSV 변환기 1종", len(r) == 1 and "JSON 포맷터" in r[0], r)
            r = search("관부가세")
            check("kw_customs", "검색 '관부가세' → 해외직구 관부가세·총액 계산기 1종", len(r) == 1 and "해외직구 관부가세·총액 계산기" in r[0], r)
            r = search("면세 한도")
            check("kw_customs_limit", "검색 '면세 한도' → 해외직구 관부가세·총액 계산기 1종", len(r) == 1 and "해외직구 관부가세·총액 계산기" in r[0], r)
            r = search("마크다운 에디터")
            check("kw_markdown", "검색 '마크다운 에디터' → 마크다운 실시간 에디터·HTML 변환기 1종", len(r) == 1 and "마크다운 실시간 에디터" in r[0], r)
            r = search("HTML 변환")
            check("kw_markdown_html", "검색 'HTML 변환' → 마크다운 실시간 에디터·HTML 변환기 1종", len(r) == 1 and "마크다운 실시간 에디터" in r[0], r)
            r = search("날짜 계산기")
            check("kw_dday_name", "검색 '날짜 계산기' → 날짜 계산기 1종", len(r) == 1 and "날짜 계산기" in r[0], r)
            r = search("마크다운")
            check("kw_markdown_bare", "검색 '마크다운' → 마크다운 실시간 에디터·HTML 변환기 1종", len(r) == 1 and "마크다운 실시간 에디터" in r[0], r)
            r = search("단위 변환")
            check("kw_unit", "검색 '단위 변환' → 평수·㎡ 변환기 1종", len(r) == 1 and "평수·㎡ 변환기" in r[0], r)

            r = search("시차 계산기")
            check("kw_worldtime_sihat", "검색 '시차 계산기' → 세계 시간·해외 시차 변환기 1종", len(r) == 1 and "세계 시간" in r[0], r)
            r = search("서머타임")
            check("kw_worldtime_dst", "검색 '서머타임' → 세계 시간·해외 시차 변환기 1종", len(r) == 1 and "세계 시간" in r[0], r)
            r = search("회의 시간")
            check("kw_worldtime_meeting", "검색 '회의 시간' → 세계 시간·해외 시차 변환기 1종", len(r) == 1 and "세계 시간" in r[0], r)
            r = search("뉴욕 시간")
            check("kw_worldtime_ny", "검색 '뉴욕 시간' → 세계 시간·해외 시차 변환기 1종", len(r) == 1 and "세계 시간" in r[0], r)
            r = search("세계 시계")
            check("kw_worldtime_clock", "검색 '세계 시계' → 세계 시간·해외 시차 변환기 1종", len(r) == 1 and "세계 시간" in r[0], r)

            r = search("결혼 예산")
            check("kw_knotledger_wedding", "검색 '결혼 예산' → KnotLedger 1종", len(r) == 1 and "KnotLedger" in r[0], r)
            r = search("하객 1인당")
            check("kw_knotledger_guest", "검색 '하객 1인당' → KnotLedger 1종", len(r) == 1 and "KnotLedger" in r[0], r)
            r = search("cost per guest")
            check("kw_knotledger_cpg", "검색 'cost per guest' → KnotLedger 1종", len(r) == 1 and "KnotLedger" in r[0], r)
            r = search("웨딩 예산")
            check("kw_knotledger_wedding_ko", "검색 '웨딩 예산' → KnotLedger 1종", len(r) == 1 and "KnotLedger" in r[0], r)
            r = search("결제 타임라인")
            check("kw_knotledger_timeline", "검색 '결제 타임라인' → KnotLedger 1종", len(r) == 1 and "KnotLedger" in r[0], r)

            # clear button
            check("search_clear_visible", "검색어 입력 시 지우기(✕) 버튼 노출", pg.locator("#searchClear").is_visible())
            pg.click("#searchClear")
            pg.wait_for_timeout(100)
            check("search_clear_works", "지우기 버튼 → 검색어 비움 · 93개 복귀 · 상태 문구 복귀",
                  pg.input_value("#toolSearch") == "" and len(visible_hrefs(pg)) == 93 and status_text(pg) == "도구 93개")

            # ---- language chips ----
            pg.fill("#toolSearch", "")
            pg.click('#langChips [data-lang="ko"]')
            pg.wait_for_timeout(80)
            ko_titles = visible_titles(pg)
            check("lang_ko", "한국어 필터: 67종(빚 탈출 수첩·간이부가세 노트·수령액노트·누진레이더·경조사비 나침반·요금줄임표·보증금지킴표·전비나침반·구독다이어트·전월세 저울·마일리지환급표·ISA절세노트·안내문 한 장·한잔 셈·멍냥 요금 계산기·마진 한눈·연차 발생 계산기·부동산 중개보수 계산기·예금·적금 세후 이자 계산기·QR 코드 생성기·알바 인건비 계산기·설날 인사말 문구 만들기·2027 공휴일·황금연휴 플래너·셀러 상세페이지 금지어·과대광고 검사기·국민연금 수령나이·연봉 실수령액·주유비·이미지 리사이즈·글자 수·택배 규격·평수·날짜 계산기·BMI·비밀번호 생성기·할인율·색상 변환·랜덤 뽑기·JSON 포맷터·관부가세·마크다운·세계 시간 포함)", len(ko_titles) == 67 and status_text(pg) == "조건에 맞는 도구 67개 / 전체 93개", len(ko_titles))
            check("lang_aria", "활성 칩 aria-pressed=true · is-active",
                  pg.locator('#langChips [data-lang="ko"]').get_attribute("aria-pressed") == "true"
                  and pg.locator('#langChips [data-lang="ko"]').get_attribute("class").find("is-active") >= 0
                  and pg.locator('#langChips [data-lang="all"]').get_attribute("aria-pressed") == "false")
            pg.click('#langChips [data-lang="en"]')
            pg.wait_for_timeout(80)
            en_hrefs = visible_hrefs(pg)
            en_expected = {hrefs[10], hrefs[11], hrefs[12], hrefs[17], hrefs[20], hrefs[22], hrefs[28], hrefs[30], hrefs[31], hrefs[35], hrefs[37], hrefs[38], hrefs[41], hrefs[45], hrefs[50], hrefs[53], hrefs[55], hrefs[59], hrefs[61], hrefs[66], hrefs[92]}
            check("lang_en", "English 필터: 21종(…·93 KnotLedger 포함)", len(en_hrefs) == 21 and set(en_hrefs) == en_expected, len(en_hrefs))
            pg.click('#langChips [data-lang="ja"]')
            pg.wait_for_timeout(80)
            check("lang_ja", "日本語 필터: 1종(丁未録 日本語版)",
                  visible_hrefs(pg) == [MIROKU_URL] and status_text(pg) == "조건에 맞는 도구 1개 / 전체 93개", visible_titles(pg))
            pg.click('#langChips [data-lang="zh"]')
            pg.wait_for_timeout(80)
            check("lang_zh", "中文 필터: 1종(丁未录 简体中文版)",
                  visible_hrefs(pg) == [ZH_URL] and status_text(pg) == "조건에 맞는 도구 1개 / 전체 93개", visible_titles(pg))
            pg.click('#langChips [data-lang="dees"]')
            pg.wait_for_timeout(80)
            dees_hrefs = visible_hrefs(pg)
            check("lang_dees", "DE·ES 필터: 3종(독일 2 + 스페인 1)", len(dees_hrefs) == 3 and set(dees_hrefs) == {hrefs[23], hrefs[24], hrefs[25]}, len(dees_hrefs))
            pg.click('#langChips [data-lang="all"]')
            pg.wait_for_timeout(80)
            check("lang_all", "전체 언어 복귀: 93종", len(visible_hrefs(pg)) == 93)

            # ---- category chips ----
            pg.click('#catChips [data-cat="baby"]')
            pg.wait_for_timeout(80)
            baby_hrefs = visible_hrefs(pg)
            check("cat_baby", "육아·돌봄: 5종(육아지원금·안심돌봄노트·한입보드·하루숨·CubeShelf)",
                  set(baby_hrefs) == {hrefs[1], hrefs[21], hrefs[26], hrefs[27], hrefs[30]} and len(baby_hrefs) == 5, len(baby_hrefs))
            pg.click('#catChips [data-cat="tax"]')
            pg.wait_for_timeout(80)
            check("cat_tax", "세금·급여: 20종(연금나침반·차세아낀표·간이부가세 노트·TaxTally·수령액노트·ISA절세노트·연차 발생 계산기·예금·적금 세후 이자 계산기·알바 인건비 계산기·국민연금 수령나이·2027 연봉 실수령액·해외직구 관부가세 포함)", len(visible_hrefs(pg)) == 20 and ANNUAL_URL in visible_hrefs(pg) and INTEREST_URL in visible_hrefs(pg) and PARTTIME_URL in visible_hrefs(pg) and NATIONAL_PENSION_URL in visible_hrefs(pg) and SALARY_URL in visible_hrefs(pg) and CUSTOMS_URL in visible_hrefs(pg), len(visible_hrefs(pg)))
            pg.click('#catChips [data-cat="housing"]')
            pg.wait_for_timeout(80)
            check("cat_housing", "주거·대출: 13종(PayoffNote·빚 탈출 수첩·누진레이더·보증금지킴표·전월세 저울·청약나침반·부동산 중개보수 계산기·평수·㎡ 변환기 포함)", len(visible_hrefs(pg)) == 13 and BROKER_URL in visible_hrefs(pg) and UNITPYEONG_URL in visible_hrefs(pg), len(visible_hrefs(pg)))
            pg.click('#catChips [data-cat="seller"]')
            pg.wait_for_timeout(80)
            check("cat_seller", "셀러: 15종(FBALedger·MarginCart·MetricBench·BidMargin·마진 한눈·QR 코드 생성기·UTM 링크 메이커·셀러 상세페이지 금지어·과대광고 검사기·이미지 리사이즈·택배 규격 포함)", len(visible_hrefs(pg)) == 15 and QRUTM_URL in visible_hrefs(pg) and WORDCHECK_URL in visible_hrefs(pg) and IMAGERESIZE_URL in visible_hrefs(pg) and PARCEL_URL in visible_hrefs(pg), len(visible_hrefs(pg)))
            pg.click('#catChips [data-cat="other"]')
            pg.wait_for_timeout(80)
            other_hrefs = visible_hrefs(pg)
            check("cat_other", "기타: 40종(청년혜택레이더·정미록·Korean Sound Lab·경조사비 나침반·SplitNote·丁未録·丁未录·요금줄임표·전비나침반·구독다이어트·마일리지환급표·DriveLedger·CompoundSeed·안내문 한 장·한잔 셈·멍냥 요금 계산기·StayMargin·설날 인사말 문구 만들기·2027 공휴일·황금연휴 플래너·주유비·연비·N빵·글자 수 세기·날짜 계산기·BMI·비밀번호 생성기·할인율·색상 변환·랜덤 뽑기·JSON 포맷터·마크다운·세계 시간·KnotLedger 포함)", len(other_hrefs) == 40 and set(other_hrefs) == {hrefs[0], hrefs[7], hrefs[8], hrefs[9], hrefs[17], hrefs[28], hrefs[29], hrefs[33], hrefs[34], hrefs[35], hrefs[38], hrefs[44], hrefs[45], hrefs[46], hrefs[47], hrefs[48], hrefs[51], hrefs[52], hrefs[54], hrefs[57], hrefs[59], hrefs[61], hrefs[62], hrefs[63], hrefs[64], hrefs[66], hrefs[72], hrefs[73], hrefs[77], hrefs[79], hrefs[82], hrefs[83], hrefs[84], hrefs[85], hrefs[86], hrefs[87], hrefs[88], hrefs[90], hrefs[91], hrefs[92]}, len(other_hrefs))

            # combined filter: language + category + search
            pg.click('#catChips [data-cat="baby"]')
            pg.click('#langChips [data-lang="ko"]')
            pg.wait_for_timeout(80)
            check("combo_baby_ko", "조합(육아·돌봄 + 한국어): 4종", len(visible_hrefs(pg)) == 4, len(visible_hrefs(pg)))
            pg.fill("#toolSearch", "큐브")
            pg.wait_for_timeout(80)
            check("combo_search_chip", "조합 + 검색 '큐브': 한입보드 1종", visible_hrefs(pg) == [hrefs[26]], visible_titles(pg))
            pg.fill("#toolSearch", "")
            pg.click('#langChips [data-lang="en"]')
            pg.wait_for_timeout(80)
            check("combo_baby_en", "조합(육아·돌봄 + English): CubeShelf 1종",
                  visible_hrefs(pg) == [CUBESHELF_URL] and status_text(pg) == "조건에 맞는 도구 1개 / 전체 93개", visible_titles(pg))
            pg.click('#langChips [data-lang="dees"]')
            pg.wait_for_timeout(80)
            check("combo_empty", "조합(육아·돌봄 + DE·ES): 0종 → 빈 결과 안내 + 초기화 버튼",
                  len(visible_hrefs(pg)) == 0 and pg.locator("#emptyState").is_visible()
                  and status_text(pg) == "조건에 맞는 도구 0개 / 전체 93개", status_text(pg))
            pg.click("#emptyReset")
            pg.wait_for_timeout(100)
            check("empty_reset", "빈 결과 초기화 버튼 → 검색어·언어·카테고리 모두 초기화 · 93종 복귀",
                  len(visible_hrefs(pg)) == 93 and pg.input_value("#toolSearch") == ""
                  and pg.locator('#langChips [data-lang="all"]').get_attribute("aria-pressed") == "true"
                  and pg.locator('#catChips [data-cat="all"]').get_attribute("aria-pressed") == "true")

            # nonsense query → empty; Escape clears
            pg.fill("#toolSearch", "없는도구검색어xyz")
            pg.wait_for_timeout(80)
            check("search_no_result", "없는 검색어 → 빈 결과 안내", pg.locator("#emptyState").is_visible() and len(visible_hrefs(pg)) == 0)
            pg.press("#toolSearch", "Escape")
            pg.wait_for_timeout(80)
            check("search_escape", "Escape → 검색어 지우고 93종 복귀", pg.input_value("#toolSearch") == "" and len(visible_hrefs(pg)) == 93)

            # '/' shortcut focuses search
            pg.evaluate("document.activeElement && document.activeElement.blur()")
            pg.keyboard.press("/")
            pg.wait_for_timeout(60)
            check("slash_focus", "'/' 단축키 → 검색창 포커스", pg.evaluate("document.activeElement && document.activeElement.id") == "toolSearch")

            # keyboard enter moves to first result
            pg.fill("#toolSearch", "한입보드")
            pg.press("#toolSearch", "Enter")
            pg.wait_for_timeout(80)
            check("enter_focus_first", "Enter → 첫 결과 카드로 포커스 이동",
                  pg.evaluate("document.activeElement && document.activeElement.classList.contains('tool-card') && document.activeElement.href") == NEW_TOOL_URL)
            pg.click("#searchClear")
            pg.wait_for_timeout(80)

            # ---- Seoul Local Lab guides section (No. 04 추가) ----
            sll_m = pg.evaluate("""() => { const s = document.querySelector('#sll'); if (!s) return null; const r = s.getBoundingClientRect(); const cards = [...s.querySelectorAll('.sll-card')]; return { w: Math.round(r.width), cards: cards.length, cols: getComputedStyle(s.querySelector('.sll-grid')).gridTemplateColumns.split(' ').length, first: cards[0].getBoundingClientRect().width }; }""")
            check("sll_mobile", "모바일(390) 가이드 섹션: 1열 카드 4장 · 가로 넘침 0",
                  bool(sll_m) and sll_m["cards"] == 4 and sll_m["cols"] == 1 and sll_m["first"] <= 366, sll_m)

            # ---- beta tools section (하루시스템·첫 자취생 시스템) on mobile ----
            beta_m = pg.evaluate("""() => { const s = document.querySelector('#beta'); if (!s) return null; const cards = [...s.querySelectorAll('.tool-card')]; const w = Math.max(...cards.map(c => c.getBoundingClientRect().width)); return { w: Math.round(w), cards: cards.length, hrefs: cards.map(c => c.getAttribute('href')), h2: s.querySelector('h2').textContent.trim() }; }""")
            check("beta_mobile", "모바일(390): 베타 도구 섹션 2장(haru·jachi) · 카드 폭 화면 안 · 제목 '베타 도구'",
                  bool(beta_m) and beta_m["cards"] == 2 and beta_m["w"] <= 366 and beta_m["h2"] == "베타 도구" and beta_m["hrefs"] == ["./haru/", "./jachi/"], beta_m)

            # ---- mobile no h-scroll while filtered & cards compact ----
            sw = pg.evaluate("document.documentElement.scrollWidth"); iw = pg.evaluate("window.innerWidth")
            check("mobile_no_hscroll", "모바일(390px) 가로 스크롤 0", sw <= iw, f"{sw}/{iw}")
            card_box = pg.evaluate("""() => { const r = document.querySelector('#cardGrid .tool-card').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; }""")
            check("mobile_card_compact", "모바일 카드 세로형 컴팩트(높이 ≤ 230 · 첫 카드 폭 = 화면 폭 - 여백)", card_box["h"] <= 230 and card_box["w"] >= 340, card_box)

            tracker_mobile_ok = (tracker.console_errors, tracker.page_errors)

            # ===================== Desktop =====================
            ctx2 = browser.new_context(viewport={"width": 1280, "height": 900}, locale="ko-KR")
            pg2 = ctx2.new_page()
            tracker.attach(pg2, "desktop")
            pg2.goto(base + "/", wait_until="networkidle")
            check("desktop_48", "데스크톱: 93개 카드 모두 표시", len(visible_hrefs(pg2)) == 93)
            cols = pg2.evaluate("getComputedStyle(document.querySelector('.card-grid')).gridTemplateColumns.split(' ').length")
            check("desktop_3cols", "데스크톱 3열 그리드 · 93개 = 3열 정렬(31줄 · 마지막 줄 3개)", cols == 3, cols)
            sw = pg2.evaluate("document.documentElement.scrollWidth"); iw = pg2.evaluate("window.innerWidth")
            check("desktop_no_hscroll", "데스크톱 가로 스크롤 0", sw <= iw, f"{sw}/{iw}")
            # resize to tablet 800 → 2 columns, no hscroll
            pg2.set_viewport_size({"width": 800, "height": 900})
            pg2.wait_for_timeout(120)
            cols2 = pg2.evaluate("getComputedStyle(document.querySelector('.card-grid')).gridTemplateColumns.split(' ').length")
            sw2 = pg2.evaluate("document.documentElement.scrollWidth"); iw2 = pg2.evaluate("window.innerWidth")
            check("tablet_2cols", "태블릿(800px) 2열 · 가로 스크롤 0", cols2 == 2 and sw2 <= iw2, (cols2, sw2, iw2))
            sll_cols_t = pg2.evaluate("getComputedStyle(document.querySelector('.sll-grid')).gridTemplateColumns.split(' ').length")
            check("sll_tablet_2cols", "태블릿(800px): 가이드 카드 2열", sll_cols_t == 2, sll_cols_t)
            pg2.set_viewport_size({"width": 1280, "height": 900})
            pg2.wait_for_timeout(120)
            # desktop search works too
            pg2.fill("#toolSearch", "CubeShelf")
            pg2.wait_for_timeout(80)
            check("desktop_search", "데스크톱 검색 'CubeShelf' → CubeShelf 1종", visible_hrefs(pg2) == [CUBESHELF_URL])
            pg2.fill("#toolSearch", "한입보드")
            pg2.wait_for_timeout(80)
            check("desktop_search_ko", "데스크톱 검색 '한입보드' → 한입보드 1종", visible_hrefs(pg2) == [NEW_TOOL_URL])
            pg2.click("#searchClear")
            pg2.wait_for_timeout(80)

            # ---- Seoul Local Lab guides section (4호 연결) ----
            SLL_URLS = ["https://ko-fi.com/s/a59f1932cc", "https://ko-fi.com/s/63d9e06591", "https://ko-fi.com/s/ff4e318e78", "https://ko-fi.com/s/359d8b9151"]
            sll = pg2.evaluate("""() => {
                const s = document.querySelector('#sll'); if (!s) return null;
                const cards = [...s.querySelectorAll('.sll-card')].map(a => ({ href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel') || '',
                    no: a.querySelector('.sll-no').textContent.trim(), price: a.querySelector('.sll-price').textContent.trim(),
                    title: a.querySelector('h3').textContent.trim(), go: a.querySelector('.sll-go').textContent.trim() }));
                const nav = [...document.querySelectorAll('.site-nav a')].map(x => [x.getAttribute('href'), x.textContent.trim()]);
                return { cards, h2: s.querySelector('h2').textContent.trim(), nav };
            }""")
            check("sll_section", "Seoul Local Lab 가이드 섹션 + 카드 4장(1·2·3·4호) Ko-fi 실링크 · _blank · noopener noreferrer",
                  bool(sll) and [c["href"] for c in sll["cards"]] == SLL_URLS
                  and all(c["target"] == "_blank" and "noopener" in c["rel"] and "noreferrer" in c["rel"] for c in sll["cards"]),
                  sll and [c["href"] for c in sll["cards"]])
            check("sll_no04", "No. 04 Korean Postpartum Care at Home 카드 — $5.90 · 4호 신규 Ko-fi 링크 · View Guide No. 04",
                  bool(sll) and sll["cards"][3]["no"] == "No. 04" and sll["cards"][3]["title"] == "Korean Postpartum Care at Home"
                  and sll["cards"][3]["price"] == "$5.90" and sll["cards"][3]["href"] == "https://ko-fi.com/s/359d8b9151"
                  and "View Guide No. 04" in sll["cards"][3]["go"]
                  and all(c["price"] == pr for c, pr in zip(sll["cards"], ["$7.90", "$9.90", "$5.90", "$5.90"])),
                  sll and sll["cards"][3])
            check("sll_nav", "헤더 내비에 '서울 가이드'(#sll) 링크 · 93개 도구 카드와 분리(#cardGrid 밖)",
                  bool(sll) and ["#sll", "서울 가이드"] in sll["nav"] and pg2.locator("#sll .tool-card").count() == 0 and pg2.locator("#cardGrid .tool-card").count() == 93,
                  sll and sll["nav"])
            sll_cols = pg2.evaluate("getComputedStyle(document.querySelector('.sll-grid')).gridTemplateColumns.split(' ').length")
            check("sll_desktop_4cols", "데스크톱 1280: 가이드 카드 4열", sll_cols == 4, sll_cols)
            sll_no_h = pg2.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            check("sll_desktop_no_hscroll", "데스크톱 1280: 가이드 섹션 포함 가로 스크롤 0", sll_no_h)

            # ---- Beta tools section (하루시스템 베타 체험판) ----
            beta = pg2.evaluate("""() => {
                const s = document.querySelector('#beta'); if (!s) return null;
                const cards = [...s.querySelectorAll('.tool-card')].map(card => ({
                    href: card.getAttribute('href'),
                    path: new URL(card.href).pathname,
                    tag: card.querySelector('.tool-tag') ? card.querySelector('.tool-tag').textContent.trim() : '',
                    h3: card.querySelector('h3') ? card.querySelector('h3').textContent.trim() : '',
                    p: card.querySelector('p') ? card.querySelector('p').textContent.trim() : '',
                    cls: card.className,
                }));
                return {
                    h2: s.querySelector('h2') ? s.querySelector('h2').textContent.trim() : '',
                    sub: s.querySelector('.beta-sub') ? s.querySelector('.beta-sub').textContent.trim() : '',
                    cards: cards.length,
                    list: cards,
                    inGrid: !!s.closest('#cardGrid'),
                    gridCount: document.querySelectorAll('#cardGrid .tool-card').length,
                    status: document.querySelector('#finderStatus').textContent.trim(),
                };
            }""")
            b0 = beta["list"][0] if beta and beta["cards"] >= 1 else {}
            b1 = beta["list"][1] if beta and beta["cards"] >= 2 else {}
            check("beta_section", "베타 도구 섹션 — 제목 '베타 도구' · 하루시스템(./haru/)·첫 자취생 시스템(./jachi/) 카드 2장",
                  bool(beta) and beta["h2"] == "베타 도구" and beta["cards"] == 2
                  and b0.get("href") == "./haru/" and b0.get("path") == "/haru/" and b0.get("h3") == "하루시스템 — 베타 체험판" and "자기관리 루틴·할 일" in b0.get("p", "")
                  and b1.get("href") == "./jachi/" and b1.get("path") == "/jachi/" and b1.get("h3") == "첫 자취생 시스템 — 베타 체험판" and "계약 전부터 입주 후 첫 100일까지, 자취 준비를 순서대로 체크해요" in b1.get("p", "")
                  and "베타 체험판" in b1.get("tag", "") and "t-jachi" in b1.get("cls", ""),
                  beta)
            check("beta_separate", "베타 카드는 #cardGrid 밖 별도 섹션 · 기존 도구 93종·상태 문구 유지",
                  bool(beta) and beta["inGrid"] is False and beta["gridCount"] == 93 and beta["status"] == "도구 93개",
                  beta and (beta["inGrid"], beta["gridCount"], beta["status"]))
            beta_cols = pg2.evaluate("getComputedStyle(document.querySelector('#beta .card-grid')).gridTemplateColumns.split(' ').length")
            check("beta_desktop_grid", "데스크톱 1280: 베타 카드 그리드 3열 정렬", beta_cols == 3, beta_cols)
            ctx2.close()
            ctx.close()

            # ===================== Network hygiene =====================
            check("console_errors", "콘솔 에러 0", len(tracker.console_errors) == 0, tracker.console_errors[:3])
            check("page_errors", "페이지 예외 0", len(tracker.page_errors) == 0, tracker.page_errors[:3])
            check("failed_requests", "리소스 실패 0", len(tracker.failed_requests) == 0, tracker.failed_requests[:3])
            check("external_requests", "외부 요청 0건", len(tracker.external_requests) == 0, tracker.external_requests[:5])
            metrics["request_count"] = len(tracker.requests)

            browser.close()
    finally:
        try:
            httpd.shutdown(); httpd.server_close()
        except Exception:
            pass

    passed = sum(1 for r in results if r["ok"])
    failed = [r for r in results if not r["ok"]]
    report = {"total": len(results), "passed": passed, "failed": len(failed), "results": results,
              "metrics": metrics, "generated_at": datetime_now()}
    with open(REPORT_PATH, "w", encoding="utf-8") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=2)
    print(f"\n== {passed}/{len(results)} passed ==")
    for f in failed:
        print("FAILED:", f["id"], f["name"], "::", f["detail"])
    return 0 if not failed else 1


def datetime_now():
    from datetime import datetime, timedelta, timezone
    return datetime.now(timezone(timedelta(hours=9))).isoformat()


if __name__ == "__main__":
    raise SystemExit(main())
