import WebKit
import UIKit
import Capacitor
import AuthenticationServices
import CryptoKit
import WidgetKit

/// 앱 시작 화면. 기본 Capacitor 화면에 A-KICK 전용 플러그인을 붙인다.
class MainViewController: CAPBridgeViewController {
    private var navProxy: NavProxy?
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(AKickPlugin())
        // 화면 왼쪽 가장자리에서 밀면 뒤로 가기 (사파리처럼)
        webView?.allowsBackForwardNavigationGestures = true
        // 뒤로 가기 중 생기는 일시적인 실패로 '인터넷 연결 확인' 화면이 뜨지 않게
        if let wv = webView { let p = NavProxy(base: wv.navigationDelegate); navProxy = p; wv.navigationDelegate = p }
    }
}

/// Capacitor 기본 처리 앞에서 실패를 한 번 걸러준다.
/// - 취소·중단(뒤로 가기, 스와이프 도중)은 무시
/// - 그 밖의 실패는 같은 주소를 한 번 새로 불러보고, 그래도 안 되면 원래대로(오프라인 화면)
final class NavProxy: NSObject, WKNavigationDelegate {
    weak var base: WKNavigationDelegate?
    private var retried: URL?
    init(base: WKNavigationDelegate?) { self.base = base }
    override func responds(to aSelector: Selector!) -> Bool { super.responds(to: aSelector) || (base?.responds(to: aSelector) ?? false) }
    override func forwardingTarget(for aSelector: Selector!) -> Any? { (base?.responds(to: aSelector) ?? false) ? base : nil }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if !retry(webView, error) { base?.webView?(webView, didFailProvisionalNavigation: navigation, withError: error) }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if !retry(webView, error) { base?.webView?(webView, didFail: navigation, withError: error) }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        retried = nil
        base?.webView?(webView, didFinish: navigation)
    }
    /// true면 여기서 처리 끝 (Capacitor 오류 화면으로 넘기지 않음)
    private func retry(_ webView: WKWebView, _ error: Error) -> Bool {
        let e = error as NSError
        if e.code == NSURLErrorCancelled || (e.domain == "WebKitErrorDomain" && e.code == 102) { return true }
        let url = (e.userInfo[NSURLErrorFailingURLErrorKey] as? URL) ?? webView.url
        if let u = url, u.host == "apharmga.github.io", retried != u {
            retried = u
            webView.load(URLRequest(url: u, cachePolicy: .reloadIgnoringLocalCacheData))
            return true
        }
        retried = nil
        return false
    }
}

/// 웹앱(apharmga.github.io/a-kick)에서 부르는 아이폰 전용 기능.
/// - appleSignIn: Apple로 로그인 → Firebase에 넣을 idToken과 rawNonce를 돌려준다.
/// - googleSignIn: 사파리 로그인 창(ASWebAuthenticationSession)으로 Google 로그인 → idToken을 돌려준다.
///   (Google은 앱 안 웹뷰 로그인을 막기 때문에 이 방식이 필요하다.)
@objc(AKickPlugin)
public class AKickPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "AKickPlugin"
    public let jsName = "AKick"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "appleSignIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "googleSignIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setWidget", returnType: CAPPluginReturnPromise)
    ]

    private var appleCall: CAPPluginCall?
    private var appleNonce = ""
    private var webSession: ASWebAuthenticationSession?

    // MARK: 앱 정보
    @objc func info(_ call: CAPPluginCall) {
        let b = Bundle.main
        call.resolve([
            "version": b.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "",
            "build": b.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "",
            "google": !googleClientId().isEmpty
        ])
    }

    // MARK: 홈 화면 위젯 (다음 경기)
    static let appGroup = "group.com.anqua.akick"
    @objc func setWidget(_ call: CAPPluginCall) {
        let json = call.getString("json") ?? "{}"
        UserDefaults(suiteName: AKickPlugin.appGroup)?.set(json, forKey: "next")
        if #available(iOS 14.0, *) { WidgetCenter.shared.reloadAllTimelines() }
        call.resolve()
    }

    // MARK: Apple 로그인
    @objc func appleSignIn(_ call: CAPPluginCall) {
        appleCall = call
        appleNonce = AKickPlugin.randomString(32)
        DispatchQueue.main.async {
            let req = ASAuthorizationAppleIDProvider().createRequest()
            req.requestedScopes = [.fullName, .email]
            req.nonce = AKickPlugin.sha256(self.appleNonce)
            let ctl = ASAuthorizationController(authorizationRequests: [req])
            ctl.delegate = self
            ctl.presentationContextProvider = self
            ctl.performRequests()
        }
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let call = appleCall else { return }
        appleCall = nil
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let data = cred.identityToken, let token = String(data: data, encoding: .utf8) else {
            call.reject("Apple 로그인 정보를 받지 못했어요")
            return
        }
        let name = [cred.fullName?.familyName, cred.fullName?.givenName].compactMap { $0 }.joined()
        let code = cred.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        call.resolve(["idToken": token, "rawNonce": appleNonce, "authorizationCode": code, "email": cred.email ?? "", "name": name])
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        guard let call = appleCall else { return }
        appleCall = nil
        let canceled = (error as? ASAuthorizationError)?.code == .canceled
        call.reject(canceled ? "canceled" : error.localizedDescription)
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return anchor()
    }

    // MARK: Google 로그인 (PKCE, 클라이언트 비밀값 없음)
    private func googleClientId() -> String {
        let v = (Bundle.main.object(forInfoDictionaryKey: "AKickGoogleClientID") as? String ?? "").trimmingCharacters(in: .whitespaces)
        return v.hasSuffix(".apps.googleusercontent.com") ? v : ""
    }

    @objc func googleSignIn(_ call: CAPPluginCall) {
        let clientId = googleClientId()
        if clientId.isEmpty { call.reject("Google 로그인이 아직 설정되지 않았어요"); return }
        let scheme = "com.googleusercontent.apps." + clientId.replacingOccurrences(of: ".apps.googleusercontent.com", with: "")
        let redirect = scheme + ":/oauth2redirect"
        let verifier = AKickPlugin.randomString(64)
        let challenge = AKickPlugin.base64url(Data(SHA256.hash(data: Data(verifier.utf8))))
        var comp = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        comp.queryItems = [
            URLQueryItem(name: "client_id", value: clientId),
            URLQueryItem(name: "redirect_uri", value: redirect),
            URLQueryItem(name: "response_type", value: "code"),
            URLQueryItem(name: "scope", value: "openid email profile"),
            URLQueryItem(name: "code_challenge", value: challenge),
            URLQueryItem(name: "code_challenge_method", value: "S256"),
            URLQueryItem(name: "prompt", value: "select_account")
        ]
        DispatchQueue.main.async {
            let session = ASWebAuthenticationSession(url: comp.url!, callbackURLScheme: scheme) { url, error in
                self.webSession = nil
                if let error = error {
                    let canceled = (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin
                    call.reject(canceled ? "canceled" : error.localizedDescription)
                    return
                }
                guard let url = url,
                      let code = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "code" })?.value else {
                    call.reject("Google 로그인 코드를 받지 못했어요")
                    return
                }
                self.exchange(code: code, clientId: clientId, redirect: redirect, verifier: verifier, call: call)
            }
            session.presentationContextProvider = self
            session.prefersEphemeralWebBrowserSession = false
            self.webSession = session
            if !session.start() { call.reject("로그인 창을 열 수 없어요") }
        }
    }

    private func exchange(code: String, clientId: String, redirect: String, verifier: String, call: CAPPluginCall) {
        var req = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
        req.httpMethod = "POST"
        req.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        var body = URLComponents()
        body.queryItems = [
            URLQueryItem(name: "code", value: code),
            URLQueryItem(name: "client_id", value: clientId),
            URLQueryItem(name: "redirect_uri", value: redirect),
            URLQueryItem(name: "code_verifier", value: verifier),
            URLQueryItem(name: "grant_type", value: "authorization_code")
        ]
        req.httpBody = body.percentEncodedQuery?.data(using: .utf8)
        URLSession.shared.dataTask(with: req) { data, _, err in
            guard err == nil, let data = data,
                  let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                  let idToken = json["id_token"] as? String else {
                call.reject("Google 로그인을 마치지 못했어요")
                return
            }
            call.resolve(["idToken": idToken, "accessToken": json["access_token"] as? String ?? ""])
        }.resume()
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        return anchor()
    }

    // MARK: 도우미
    private func anchor() -> ASPresentationAnchor {
        if let w = bridge?.viewController?.view.window { return w }
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.flatMap { $0.windows }.first { $0.isKeyWindow } ?? ASPresentationAnchor()
    }

    static func randomString(_ length: Int) -> String {
        let chars = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-._")
        var out = ""
        var rng = SystemRandomNumberGenerator()
        for _ in 0..<length { out.append(chars[Int(rng.next() % UInt64(chars.count))]) }
        return out
    }

    static func sha256(_ s: String) -> String {
        return SHA256.hash(data: Data(s.utf8)).map { String(format: "%02x", $0) }.joined()
    }

    static func base64url(_ d: Data) -> String {
        return d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
}
