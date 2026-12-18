<!DOCTYPE HTML>
<html lang="en">
<head>
<!-- #include virtual="/database.asp" -->
<!-- #include virtual="/shared/functions/functions.asp" -->

<!-- #include virtual="/frontend/functions/functions.asp" -->
<!-- #include virtual="/includes/producttemplate/standard.asp" -->
<!-- #include virtual="/custom/shop/basketView.asp" -->
<% 

    Dim textDic, checkoutSetting

    dim Pageid, ProductId, ProductGroup, StrSite, StrHost, pMetaTitle, pMetaDescription
    'List of standard variables useable troughout the entireWebsite
    strPageLoaded = lcase(request.ServerVariables("URL"))
    pageId = request.QueryString("pageid")
    productId = replace(request.QueryString("productid"),".","-")
    orgProductId = replace(request.QueryString("productid"),"-",".")
    productGroup = replace(request.QueryString("productgroup"),".","-")
    strSite = "bolte.dk" ' right now hardcoded should take url inste
    strHost = request.ServerVariables("HTTP_HOST") 
    strLang = "da" ' Get from WebShopSites 
    SetText()
    Set checkoutSetting = new WebsiteSettings

    pMetaTitle = "Bolte.dk - Danmarks bedste udvalg"
    pMetaDescription = "Bolte.dk - Danmarks bedste udvalg"

    If pageId <> "" Then
        pMetaTitle = GetDefaultMetaTitle("page")
        pMetaDescription = GetDefaultMetaDescription("page")
    End If

    If productGroup <> "" Then
        pMetaTitle = GetDefaultMetaTitle("productgroup")
        pMetaDescription = GetDefaultMetaDescription("productgroup")
    End If

    If productId <> "" Then
        pMetaTitle = GetDefaultMetaTitle("product")
        pMetaDescription = GetDefaultMetaDescription("product")
    End If

    If Request.form("LogIn") <> "" then
        sMsg = FrontEndLogin(request.Form("customerId"), request.Form("Password"), 1)            
    end if

    extraCSS = ""
    extraPathCss = ""
    showbasketSummary = true
    Session("Cart.WrapperWidth") = 980
    select case strPageLoaded
        case "/shop/checkout/epay.asp"
            extraPath = "../.."
            extraPathCss = "../"
            showbasketSummary = false
    end select
%>
	<meta charset="UTF-8">
	<title><%=pMetaTitle %></title>
    <meta name="description" content="<%=pMetaDescription %>" />
    <%
    If strPageLoaded = "/shop/group.asp" Then
        %><link rel="canonical" href="http://bolte.dk/<% = productGroup %>/?side=visalle" /><%
    End If
    %>

	<script type="text/javascript" src="https://ajax.googleapis.com/ajax/libs/jquery/1/jquery.min.js"></script>
	<script type="text/javascript" src="<% = extraPath %>/js/jquery.main.js"></script>
    <script type="text/javascript" src="<% = extraPath %>/shared/js/jquery-ui-1.8.16.custom.min.js"></script>
    <script type="text/javascript" src="https://ajax.aspnetcdn.com/ajax/jquery.validate/1.9/jquery.validate.min.js"></script>
    <script type="text/javascript" src="https://ajax.aspnetcdn.com/ajax/jquery.validate/1.9/localization/messages_da.js"></script>
    <script type="text/javascript" src="<% = extraPath %>/shared/js/webshop.js"></script>
    <link type="text/css" href="<%=extraPath %>/css/styles.asp?page=<%=strPageLoaded%>&extraPath=<%=extraPathCss %>" rel="stylesheet" media="all"  />
    
    <% call WriteEditingTextHeader() %>

<script type="text/javascript">

  var _gaq = _gaq || [];
  _gaq.push(['_setAccount', 'UA-26765353-3']);
  _gaq.push(['_trackPageview']);

  (function() {
    var ga = document.createElement('script'); ga.type = 'text/javascript'; ga.async = true;
    ga.src = ('https:' == document.location.protocol ? 'https://ssl' : 'http://www') + '.google-analytics.com/ga.js';
    var s = document.getElementsByTagName('script')[0]; s.parentNode.insertBefore(ga, s);
  })();

</script>
</head>
<body>
	<div id="wrapper" class="home-page">
		<div class="wrapper-c">
			<div id="header">
				<div class="frame">
					<div class="logo-holder">
						<h1 class="logo vcard"><a class="fn">Bolte.dk</a></h1>
                        <strong class="slogan">
                         </strong>
					</div>
                    <div class="logingbox">
                        <form method="post">
                            <% 
                            if request.Form("Login") <> "" then 
                                if sMsg = false then 
                                    response.Write "<span class='error'>Fejl i login</span>"
                                end if
                            end if
                            %>
                            <% if session.contents("Customers.Customer") = "" then %>
                                <input type="text" value="Kundenummer" name="customerId" id="customerId" onclick="this.value='';"  />
                                <input type="password" value="" name="Password" id="Password" onclick="this.value='';"  />
                                <span class="smallTxt italic blue floatLeft"> Glemt kodeord?</span>
                                <span class="largeTxt blue floatRight bold">
                                    <input type="submit" value="Log ind" name="LogIn" style="color:#7695BC;width:60px;cursor:pointer;" />
                                </span>
                            <% else  %>
                                <span><a href="/shop/account/?logoff=true">Log af</a></span>
                            <% end if %>
                    
                        </form>
                    </div>
					<div class="basket">
                        <%If showbasketSummary = True Then%>
						    <strong class="title"><span data-id="text_home.text1"><%=GetText("home.text1") %></span></strong>
						    <div class="holder" id="mini_cart">
							    <!--<span class="quantity">3 varer</span>
							    <em class="price">DKK<span>2.598</span>,</em>-->
						    </div>
						    <a href="/shop/checkout/basket.asp" class="more">Vis indkøbskurv</a>
                            <script type="text/javascript">
                                $(function () {
                                    GetGeneralizeBasket('mini_cart', true, false);
                                });
                            </script>
                        <%End If %>
					</div>
				</div>
				<div class="nav-section">
					<nav>
                         <% = multiLevelMenu("DA","nav") %>
                        </nav>
					<form action="/shop/search.asp" class="search-form">
						<fieldset>
							<input type="text" value="Skriv søgeord"/>
							<input type="submit" value="GO" />
						</fieldset>
					</form>
					<span class="shadow"></span>
				</div>
			</div>
			