package handler

import (
	"context"
	"encoding/json"
	"encoding/xml"
	"glance/auth"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type seoulQuote struct{ ClosePrice, FluctuationsRatio, LocalTradedAt string }
type seoulStory struct {
	Title string `xml:"title"`
	Link  string `xml:"link"`
}

func readSeoul(i int, b []byte) any {
	if i < 2 {
		var rss struct {
			Items []seoulStory `xml:"channel>item"`
		}
		if xml.Unmarshal(b, &rss) != nil {
			return nil
		}
		var list []seoulStory
		for _, s := range rss.Items {
			u, e := url.Parse(strings.TrimSpace(s.Link))
			if e != nil || u.Scheme != "https" || u.Host == "" || s.Title == "" {
				continue
			}
			list = append(list, s)
			if len(list) == 8 {
				break
			}
		}
		return list
	}
	var q seoulQuote
	if i == 3 {
		var fx struct{ Result seoulQuote }
		json.Unmarshal(b, &fx)
		q = fx.Result
	} else {
		json.Unmarshal(b, &q)
	}
	if q.ClosePrice == "" {
		return nil
	}
	return q
}
func SeoulHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	if !auth.RequireAuth(w, r) {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 7*time.Second)
	defer cancel()
	urls := []string{"https://www.yna.co.kr/rss/news.xml", "https://www.hani.co.kr/rss/", "https://m.stock.naver.com/api/index/KOSPI/basic", "https://m.stock.naver.com/front-api/marketIndex/productDetail?category=exchange&reutersCode=FX_USDKRW"}
	var data [4]any
	done := make(chan int, 4)
	for i, u := range urls {
		go func(i int, u string) {
			defer func() { done <- i }()
			req, _ := http.NewRequestWithContext(ctx, "GET", u, nil)
			req.Header.Set("User-Agent", "Mozilla/5.0 (compatible; GlanceSeoul/1.0)")
			res, e := http.DefaultClient.Do(req)
			if e != nil {
				return
			}
			defer res.Body.Close()
			if res.StatusCode != 200 {
				return
			}
			b, e := io.ReadAll(io.LimitReader(res.Body, 2<<20))
			if e == nil {
				data[i] = readSeoul(i, b)
			}
		}(i, u)
	}
	for range urls {
		<-done
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(data)
}
